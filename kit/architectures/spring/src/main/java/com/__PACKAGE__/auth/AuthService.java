package com.__PACKAGE__.auth;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
class AuthService {

	record Login(CurrentUser user, String token) {
	}

	private final UserRepository users;

	private final Sessions sessions;

	private final LoginAttempts attempts;

	private final PasswordEncoder passwords;

	private final String nobody;

	AuthService(UserRepository users, Sessions sessions, LoginAttempts attempts, PasswordEncoder passwords) {
		this.users = users;
		this.sessions = sessions;
		this.attempts = attempts;
		this.passwords = passwords;
		this.nobody = passwords.encode("no user has this password");
	}

	Login login(String email, String password) {
		attempts.count(email);
		var user = users.findByEmail(email);
		// Checks a password even when there is no user, so that the time does not tell.
		var matches = passwords.matches(password, user.map(User::getPasswordHash).orElse(nobody));
		var valid = user.filter(found -> matches && found.isActive())
			// One message for every case, so that it does not tell which e-mails exist.
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "E-mail ou senha incorretos"));
		attempts.clear(email);
		return new Login(valid.toCurrentUser(), sessions.open(valid.getId()));
	}
}
