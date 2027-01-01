package com.__PACKAGE__.auth;

import com.fasterxml.jackson.annotation.JsonValue;
import java.util.List;
import java.util.Locale;

// Add the permissions of each new module here, and give them to the roles. A
// new role also needs a migration, because the database checks the values.
public enum Role {

	ADMIN("products:read", "products:write"),

	OPERATOR("products:read", "products:write"),

	VIEWER("products:read");

	private final List<String> permissions;

	Role(String... permissions) {
		this.permissions = List.of(permissions);
	}

	List<String> permissions() {
		return permissions;
	}

	@JsonValue
	String code() {
		return name().toLowerCase(Locale.ROOT);
	}
}
