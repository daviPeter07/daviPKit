package com.__PACKAGE__.products;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.__PACKAGE__.ApiTest;
import com.__PACKAGE__.auth.Role;
import com.__PACKAGE__.auth.TestUsers;
import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@ApiTest
class ProductTest {

	@Autowired
	MockMvc http;

	@Autowired
	TestUsers users;

	Cookie operator;

	@BeforeEach
	void signIn() throws Exception {
		operator = users.signIn(Role.OPERATOR);
	}

	ResultActions send(MockHttpServletRequestBuilder request, String body) throws Exception {
		return http.perform(request.cookie(operator).contentType(MediaType.APPLICATION_JSON).content(body));
	}

	ResultActions create(String name, String price) throws Exception {
		return send(post("/api/products"), "{\"name\":\"%s\",\"price\":\"%s\"}".formatted(name, price));
	}

	String createdId(String name) throws Exception {
		var response = create(name, "10.50").andExpect(status().isCreated()).andReturn().getResponse();
		return JsonPath.read(response.getContentAsString(), "$.id");
	}

	@Test
	void createsAProductAndFindsItByPartOfTheName() throws Exception {
		createdId("Café");
		createdId("Chá");
		http.perform(get("/api/products").param("search", "CAFE").cookie(operator))
			.andExpect(status().isOk())
			.andExpect(jsonPath("$.total").value(1))
			.andExpect(jsonPath("$.items[0].name").value("Café"))
			.andExpect(jsonPath("$.items[0].price").value("10.50"))
			.andExpect(jsonPath("$.items[0].active").value(true))
			.andExpect(jsonPath("$.items[0].sortName").doesNotExist());
	}

	@Test
	void explainsWhichFieldIsInvalid() throws Exception {
		create("", "1,5").andExpect(status().isUnprocessableContent())
			.andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
			.andExpect(jsonPath("$.errors[*].field", Matchers.containsInAnyOrder("name", "price")));
		send(post("/api/products"), "{\"name\":\"Café\",\"price\":\"1\",\"active\":\"maybe\"}")
			.andExpect(status().isUnprocessableContent())
			.andExpect(jsonPath("$.errors[0].field").value("active"));
	}

	@Test
	void refusesTwoProductsWithTheSameName() throws Exception {
		createdId("Café");
		create("Café", "1").andExpect(status().isConflict())
			.andExpect(jsonPath("$.detail").value("Já existe um produto com este nome"));
	}

	@Test
	void updatesOnlyWhatWasSent() throws Exception {
		send(patch("/api/products/{id}", createdId("Café")), "{\"price\":\"12\"}").andExpect(status().isOk())
			.andExpect(jsonPath("$.name").value("Café"))
			.andExpect(jsonPath("$.price").value("12.00"));
	}

	@Test
	void findsAProductByItsNewNameAfterAnUpdate() throws Exception {
		send(patch("/api/products/{id}", createdId("Café")), "{\"name\":\"Água\",\"active\":false}")
			.andExpect(status().isOk());
		http.perform(get("/api/products").param("search", "agua").param("active", "false").cookie(operator))
			.andExpect(jsonPath("$.total").value(1));
	}

	@Test
	void deletes() throws Exception {
		var id = createdId("Café");
		http.perform(delete("/api/products/{id}", id).cookie(operator)).andExpect(status().isNoContent());
		http.perform(delete("/api/products/{id}", id).cookie(operator)).andExpect(status().isNotFound());
	}
}
