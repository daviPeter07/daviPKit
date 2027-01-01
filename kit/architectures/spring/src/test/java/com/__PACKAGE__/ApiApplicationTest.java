package com.__PACKAGE__;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.__PACKAGE__.auth.Role; // dp:auth
import com.__PACKAGE__.auth.TestUsers; // dp:auth
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@ApiTest
class ApiApplicationTest {

	@Autowired
	MockMvc http;

	// dp:auth {
	@Autowired
	TestUsers users;

	// dp:auth }
	@Test
	void reportsThatItIsHealthy() throws Exception {
		http.perform(get("/health")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("UP"));
	}

	@Test
	void answersUnknownRoutesAsAProblem() throws Exception {
		http.perform(get("/api/unknown").cookie(users.signIn(Role.VIEWER))) // dp:auth
		// dp:no-auth| http.perform(get("/api/unknown"))
			.andExpect(status().isNotFound())
			.andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));
	}
}
