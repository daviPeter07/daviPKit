package com.__PACKAGE__.auth;

import com.__PACKAGE__.shared.Duplicate;
import jakarta.validation.Validator;
import java.io.Console;
import java.util.Arrays;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Creates a user from the terminal. It is how the first administrator is born:
 *
 * <pre>
 * ./mvnw -q spring-boot:run -P create-user
 * USER_PASSWORD=... java -jar api.jar --spring.profiles.active=create-user --name=Ana --email=ana@example.com --role=admin
 * </pre>
 */
@Component
@Profile("create-user")
class CreateUser implements ApplicationRunner {

	private final UserRepository users;

	private final PasswordEncoder passwords;

	private final Validator validator;

	CreateUser(UserRepository users, PasswordEncoder passwords, Validator validator) {
		this.users = users;
		this.passwords = passwords;
		this.validator = validator;
	}

	@Override
	public void run(ApplicationArguments args) {
		var console = System.console();
		var name = option(args, "name", console, "Nome: ", "");
		var email = option(args, "email", console, "E-mail: ", "");
		var role = option(args, "role", console, "Papel (admin, operator ou viewer) [admin]: ", "admin");
		var password = System.getenv("USER_PASSWORD");
		if (password == null && console != null) {
			var typed = console.readPassword("Senha: ");
			password = typed == null ? null : new String(typed);
		}

		var user = new NewUser(name, email, toRole(role), password);
		var problems = validator.validate(user);
		if (!problems.isEmpty()) {
			problems.forEach(problem -> System.err.println(problem.getPropertyPath() + ": " + problem.getMessage()));
			System.exit(1);
		}
		try {
			users.save(new User(user.name(), user.email(), passwords.encode(user.password()), user.role()));
		}
		catch (DataIntegrityViolationException exception) {
			if (!Duplicate.is(exception)) {
				throw exception;
			}
			System.err.println("Já existe um usuário com o e-mail " + user.email() + ".");
			System.exit(1);
		}
		System.out.println("Usuário " + user.email() + " criado como " + user.role().code() + ".");
	}

	private static String option(ApplicationArguments args, String name, Console console, String question,
			String fallback) {
		if (args.containsOption(name)) {
			return String.join("", args.getOptionValues(name));
		}
		var answer = console == null ? null : console.readLine(question);
		return answer == null || answer.isBlank() ? fallback : answer;
	}

	private static Role toRole(String code) {
		return Arrays.stream(Role.values()).filter(role -> role.code().equals(code.strip())).findFirst().orElse(null);
	}
}
