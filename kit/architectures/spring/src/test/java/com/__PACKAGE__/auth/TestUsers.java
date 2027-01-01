package com.__PACKAGE__.auth;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.servlet.http.Cookie;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/** Creates users and signs them in. Tests ask for it with @Autowired. */
public class TestUsers {

	public static final String PASSWORD = "correct horse battery";

	private final UserRepository users;

	private final PasswordEncoder passwords;

	private final MockMvc http;

	TestUsers(UserRepository users, PasswordEncoder passwords, MockMvc http) {
		this.users = users;
		this.passwords = passwords;
		this.http = http;
	}

	/** Returns the e-mail. */
	public String create(Role role) {
		var email = role.code() + "-" + UUID.randomUUID() + "@example.com";
		users.saveAndFlush(new User(role.code(), email, passwords.encode(PASSWORD), role));
		return email;
	}

	public ResultActions login(String email, String password) throws Exception {
		return http.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
			.content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(email, password)));
	}

	/** The session cookie of a new user with this role. */
	public Cookie signIn(Role role) throws Exception {
		return login(create(role), PASSWORD).andExpect(status().isOk()).andReturn().getResponse().getCookie("session");
	}
}
