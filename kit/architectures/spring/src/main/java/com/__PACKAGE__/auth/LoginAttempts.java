package com.__PACKAGE__.auth;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.web.server.ResponseStatusException;

@Repository
class LoginAttempts {

	private static final int MAX = 5;

	private static final int MINUTES = 15;

	private final JdbcClient db;

	LoginAttempts(JdbcClient db) {
		this.db = db;
	}

	// Call it before checking the password, and outside a transaction that may be
	// undone. It is one statement, so that many requests at the same time do not
	// get extra attempts. By e-mail and not by IP, because behind the web server
	// every user has the same IP.
	void count(String email) {
		record Attempt(int count, int seconds) {
		}
		var attempt = db.sql("""
				INSERT INTO login_attempts AS a (email, count, expires_at)
				VALUES (:email, 1, now() + make_interval(mins => :minutes))
				ON CONFLICT (email) DO UPDATE SET
				    count = CASE WHEN a.expires_at < now() THEN 1 ELSE a.count + 1 END,
				    expires_at = CASE WHEN a.expires_at < now() THEN excluded.expires_at ELSE a.expires_at END
				RETURNING count, ceil(extract(epoch FROM expires_at - now()))::int AS seconds""")
			.param("email", email)
			.param("minutes", MINUTES)
			.query(Attempt.class)
			.single();
		if (attempt.count() > MAX) {
			throw new TooManyAttempts(attempt.seconds());
		}
	}

	/** After a login that worked. Also removes the ones that do not count anymore. */
	void clear(String email) {
		db.sql("DELETE FROM login_attempts WHERE email = :email OR expires_at < now()").param("email", email).update();
	}

	static class TooManyAttempts extends ResponseStatusException {

		private final int seconds;

		TooManyAttempts(int seconds) {
			super(HttpStatus.TOO_MANY_REQUESTS, message(Math.ceilDiv(seconds, 60)));
			this.seconds = seconds;
		}

		@Override
		public HttpHeaders getHeaders() {
			var headers = new HttpHeaders();
			headers.set(HttpHeaders.RETRY_AFTER, String.valueOf(seconds));
			return headers;
		}

		private static String message(int minutes) {
			return "Muitas tentativas. Espere %d %s e tente de novo".formatted(minutes, minutes == 1 ? "minuto" : "minutos");
		}
	}
}
