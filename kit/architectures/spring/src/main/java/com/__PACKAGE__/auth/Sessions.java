package com.__PACKAGE__.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

/** The sessions live in the database, which only has the hash of each token. */
@Repository
class Sessions {

	static final Duration DURATION = Duration.ofDays(7);

	private final SecureRandom random = new SecureRandom();

	private final JdbcClient db;

	Sessions(JdbcClient db) {
		this.db = db;
	}

	/** Returns the token, which only the browser of the user keeps. */
	@Transactional
	String open(UUID userId) {
		var bytes = new byte[32];
		random.nextBytes(bytes);
		var token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
		db.sql("DELETE FROM sessions WHERE expires_at < now()").update();
		db.sql("""
				INSERT INTO sessions (token_hash, user_id, expires_at)
				VALUES (:hash, :user, now() + make_interval(secs => :seconds))""")
			.param("hash", sha256(token))
			.param("user", userId)
			.param("seconds", DURATION.toSeconds())
			.update();
		return token;
	}

	Optional<CurrentUser> findUser(String token) {
		return db.sql("""
				SELECT u.id, u.name, u.email, u.role FROM sessions s JOIN users u ON u.id = s.user_id
				WHERE s.token_hash = :hash AND s.expires_at > now() AND u.active""")
			.param("hash", sha256(token))
			.query(CurrentUser.class)
			.optional();
	}

	void close(String token) {
		db.sql("DELETE FROM sessions WHERE token_hash = :hash").param("hash", sha256(token)).update();
	}

	private static String sha256(String text) {
		try {
			var digest = MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(digest);
		}
		catch (NoSuchAlgorithmException exception) {
			throw new IllegalStateException(exception); // every Java has SHA-256
		}
	}
}
