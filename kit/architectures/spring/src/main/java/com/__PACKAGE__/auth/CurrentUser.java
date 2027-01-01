package com.__PACKAGE__.auth;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;
import java.util.UUID;

/**
 * Who is signed in, and what the client may know about them. In a controller:
 * {@code list(@AuthenticationPrincipal CurrentUser user)}.
 */
public record CurrentUser(UUID id, String name, String email, Role role) {

	@JsonProperty
	public List<String> permissions() {
		return role.permissions();
	}
}
