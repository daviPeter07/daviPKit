package com.__PACKAGE__.auth;

import static com.__PACKAGE__.auth.TestUsers.PASSWORD;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.__PACKAGE__.ApiTest;
import com.__PACKAGE__.auth.SecurityConfiguration.RouteCheck;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.method.HandlerMethod;

@ApiTest
class AuthTest {

	@Autowired
	MockMvc http;

	@Autowired
	TestUsers users;

	@Autowired
	JdbcClient db;

	static class ForgottenController {

		void read() {
		}
	}

	@Test
	void doesNotStartWithARouteThatForgotToSayWhoMayUseIt() throws Exception {
		var route = new HandlerMethod(new ForgottenController(), ForgottenController.class.getDeclaredMethod("read"));
		assertThatThrownBy(() -> new RouteCheck(List.of(route))).hasMessageContaining("ForgottenController#read");
	}

	@Test
	void letsAViewerReadAndNotChange() throws Exception {
		var viewer = users.signIn(Role.VIEWER);
		http.perform(get("/api/products").cookie(viewer)).andExpect(status().isOk());
		http.perform(post("/api/products").cookie(viewer)
			.contentType(MediaType.APPLICATION_JSON)
			.content("{\"name\":\"Café\",\"price\":\"1\"}")).andExpect(status().isForbidden());
	}

	@Test
	void endsTheSessionOfAUserWhoIsDeactivated() throws Exception {
		var email = users.create(Role.ADMIN);
		var session = users.login(email, PASSWORD).andReturn().getResponse().getCookie("session");
		http.perform(get("/api/auth/me").cookie(session)).andExpect(status().isOk());
		db.sql("UPDATE users SET active = false WHERE email = ?").param(email).update();
		http.perform(get("/api/auth/me").cookie(session)).andExpect(status().isUnauthorized());
	}

	@Test
	void refusesAnExpiredSession() throws Exception {
		var session = users.signIn(Role.ADMIN);
		db.sql("UPDATE sessions SET expires_at = now() - interval '1 second'").update();
		http.perform(get("/api/auth/me").cookie(session)).andExpect(status().isUnauthorized());
	}

	@Test
	void doesNotKeepTheTokenOrThePasswordInTheDatabase() throws Exception {
		var email = users.create(Role.ADMIN);
		var response = users.login(email, PASSWORD).andReturn().getResponse();
		var hashes = db.sql("SELECT token_hash FROM sessions").query(String.class).list();
		assertThat(hashes).isNotEmpty().doesNotContain(response.getCookie("session").getValue());
		assertThat(db.sql("SELECT password_hash FROM users WHERE email = ?").param(email).query(String.class).single())
			.startsWith("$argon2id$");
		assertThat(response.getContentAsString()).doesNotContain("argon2");
	}

	@Test
	void onlySendsTheCookieOverHttpsUnlessItIsDevelopment() throws Exception {
		users.login(users.create(Role.ADMIN), PASSWORD)
			.andExpect(cookie().secure("session", true))
			.andExpect(cookie().httpOnly("session", true));
	}

	@Test
	void allowsANewAttemptAfterTheWaitAndALoginClearsTheCount() throws Exception {
		var email = users.create(Role.ADMIN);
		for (var i = 0; i < 5; i++) {
			users.login(email, "wrong").andExpect(status().isUnauthorized());
		}
		users.login(email, PASSWORD).andExpect(status().isTooManyRequests());
		db.sql("UPDATE login_attempts SET expires_at = now() - interval '1 second'").update();
		users.login(email, PASSWORD).andExpect(status().isOk());
		users.login(email, "wrong").andExpect(status().isUnauthorized());
	}
}
