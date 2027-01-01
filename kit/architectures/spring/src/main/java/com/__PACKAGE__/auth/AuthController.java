package com.__PACKAGE__.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
class AuthController {

	static final String SESSION_COOKIE = "session";

	record LoginRequest(
			@NotBlank(message = "Informe o e-mail") @Email(message = "Informe um e-mail válido") @Size(max = 254) String email,
			@NotEmpty(message = "Informe a senha") @Size(max = 128) String password) {

		LoginRequest {
			email = NewUser.normalizeEmail(email);
		}
	}

	private final AuthService auth;

	private final Sessions sessions;

	private final boolean secureCookie;

	AuthController(AuthService auth, Sessions sessions, @Value("${session.secure-cookie}") boolean secureCookie) {
		this.auth = auth;
		this.sessions = sessions;
		this.secureCookie = secureCookie;
	}

	@PostMapping("/login")
	@PreAuthorize("permitAll()")
	ResponseEntity<CurrentUser> login(@Valid @RequestBody LoginRequest body) {
		var login = auth.login(body.email(), body.password());
		return ResponseEntity.ok()
			.header(HttpHeaders.SET_COOKIE, cookie(login.token(), Sessions.DURATION))
			.body(login.user());
	}

	@PostMapping("/logout")
	@PreAuthorize("permitAll()")
	ResponseEntity<Void> logout(@CookieValue(name = SESSION_COOKIE, required = false) String token) {
		if (token != null) {
			sessions.close(token);
		}
		return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookie("", Duration.ZERO)).build();
	}

	@GetMapping("/me")
	@PreAuthorize("isAuthenticated()")
	CurrentUser me(@AuthenticationPrincipal CurrentUser user) {
		return user;
	}

	// JavaScript cannot read it, other sites cannot send it with a form, and
	// outside development it only travels over HTTPS.
	private String cookie(String value, Duration maxAge) {
		return ResponseCookie.from(SESSION_COOKIE, value)
			.httpOnly(true)
			.sameSite("Lax")
			.secure(secureCookie)
			.path("/")
			.maxAge(maxAge)
			.build()
			.toString();
	}
}
