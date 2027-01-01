package com.__PACKAGE__;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.security.autoconfigure.UserDetailsServiceAutoConfiguration; // dp:auth

// dp:auth {
// Without the user that Spring Security invents: ours are in the database.
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
// dp:auth }
// dp:no-auth| @SpringBootApplication
public class ApiApplication {

	public static void main(String[] args) {
		SpringApplication.run(ApiApplication.class, args);
	}
}
