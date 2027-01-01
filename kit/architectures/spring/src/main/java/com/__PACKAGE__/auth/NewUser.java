package com.__PACKAGE__.auth;

import com.__PACKAGE__.shared.Text;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.Locale;

record NewUser(@NotBlank(message = "Informe o nome") @Size(max = 120) String name,
		@NotBlank(message = "Informe o e-mail") @Email(message = "Informe um e-mail válido") @Size(max = 254) String email,
		@NotNull(message = "Use admin, operator ou viewer") Role role,
		@NotNull(message = "Informe a senha") @Size(min = 12,
				message = "A senha precisa de pelo menos 12 caracteres") @Size(max = 128) String password) {

	NewUser {
		name = Text.strip(name);
		email = normalizeEmail(email);
	}

	static String normalizeEmail(String email) {
		return email == null ? null : email.strip().toLowerCase(Locale.ROOT);
	}

	/** So that the password never goes to a log. */
	@Override
	public String toString() {
		return "NewUser[" + email + "]";
	}
}
