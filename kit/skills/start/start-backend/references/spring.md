# Spring Boot

## Create

Use the newest Java LTS that is installed (`java -version`): 25, 21 or 17.

```sh
curl https://start.spring.io/starter.zip -o api.zip \
  -d type=maven-project -d language=java -d javaVersion=25 \
  -d groupId=com.example -d artifactId=api -d name=api -d packageName=com.example.api \
  -d dependencies=web,validation,actuator
unzip api.zip -d apps/api && rm api.zip
```

In PowerShell use `curl.exe` and `Expand-Archive`. Ask for the real group instead of `com.example`. If the project will have a database, add `data-jpa,flyway,postgresql,docker-compose,testcontainers` to `dependencies` only when you set the database up in the same task: with them, the app does not start without a database.

## Files

Replace `application.properties` with `application.yaml`:

```yaml
spring:
  application:
    name: api
  mvc:
    problemdetails:
      enabled: true

server:
  port: ${PORT:3001}

management:
  endpoints:
    web:
      base-path: /
      exposure:
        include: health
```

`base-path: /` puts the health check at `/health`. Do not expose other Actuator endpoints. Spring does not read `.env`: give a required variable no default (`${NAME}`), and the app stops when it is missing.

`shared/ApiConfiguration.java` puts every controller under `/api`:

```java
package com.example.api.shared;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.method.HandlerTypePredicate;
import org.springframework.web.servlet.config.annotation.PathMatchConfigurer;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
class ApiConfiguration implements WebMvcConfigurer {

	@Override
	public void configurePathMatch(PathMatchConfigurer configurer) {
		configurer.addPathPrefix("/api", HandlerTypePredicate.forAnnotation(RestController.class)
				.and(HandlerTypePredicate.forBasePackage("com.example.api")));
	}
}
```

`shared/NotFoundException.java` is a `RuntimeException` with a message.

`shared/ProblemHandler.java`:

```java
package com.example.api.shared;

import java.util.List;
import java.util.stream.Stream;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** Every error leaves the API as application/problem+json (RFC 9457). */
@RestControllerAdvice
class ProblemHandler extends ResponseEntityExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(ProblemHandler.class);

	record InvalidField(String field, String message) {
	}

	@ExceptionHandler
	ProblemDetail handle(NotFoundException exception) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, exception.getMessage());
	}

	@ExceptionHandler
	ProblemDetail handle(RuntimeException exception) {
		log.error("Unexpected error", exception);
		return ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR, "Unexpected error");
	}

	@Override
	protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException exception,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		return invalid(exception, headers, request, exception.getFieldErrors().stream()
				.map(error -> new InvalidField(error.getField(), error.getDefaultMessage())));
	}

	@Override
	protected ResponseEntity<Object> handleHandlerMethodValidationException(HandlerMethodValidationException exception,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		return invalid(exception, headers, request, exception.getParameterValidationResults().stream()
				.flatMap(result -> result.getResolvableErrors().stream()
						.map(error -> new InvalidField(error instanceof FieldError field ? field.getField()
								: result.getMethodParameter().getParameterName(), error.getDefaultMessage()))));
	}

	private ResponseEntity<Object> invalid(Exception exception, HttpHeaders headers, WebRequest request,
			Stream<InvalidField> errors) {
		var problem = ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_CONTENT, "Invalid data");
		problem.setProperty("errors", List.copyOf(errors.toList()));
		return handleExceptionInternal(exception, problem, headers, HttpStatus.UNPROCESSABLE_CONTENT, request);
	}
}
```

## Rules of the framework

- Inject by constructor. Fields are `final`.
- Request and response bodies are `record`s. An entity never leaves the service as JSON.
- Classes are package-private unless another domain needs them.

## Test

Use `@SpringBootTest` with `@AutoConfigureMockMvc`, which since Spring Boot 4 is in `org.springframework.boot.webmvc.test.autoconfigure`:

```java
http.perform(get("/health")).andExpect(status().isOk());
http.perform(get("/api/unknown")).andExpect(status().isNotFound())
		.andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));
```

## Check

```sh
./mvnw verify            # Windows: .\mvnw.cmd verify
./mvnw spring-boot:run   # http://localhost:3001/health
```
