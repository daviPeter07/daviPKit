package com.__PACKAGE__.shared;

import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.TypeMismatchException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException; // dp:auth
import org.springframework.security.core.AuthenticationException; // dp:auth
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import tools.jackson.databind.DatabindException;

/**
 * Every error leaves the API as application/problem+json (RFC 9457). To answer
 * one, throw a ResponseStatusException with the message that the person reads.
 */
@RestControllerAdvice
class ProblemHandler extends ResponseEntityExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(ProblemHandler.class);

	record InvalidField(String field, String message) {
	}

	// dp:auth {
	@ExceptionHandler
	ProblemDetail handle(AuthenticationException exception) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, "Entre para continuar");
	}

	@ExceptionHandler
	ProblemDetail handle(AccessDeniedException exception) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.FORBIDDEN, "Você não tem permissão para fazer isso");
	}

	// dp:auth }
	@ExceptionHandler
	ProblemDetail handle(Exception exception) {
		log.error("Unexpected error", exception);
		return ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR, "Erro inesperado");
	}

	/** A field of the body breaks a rule. */
	@Override
	protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException exception,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		return invalid(exception, request, exception.getFieldErrors().stream()
			.map(error -> new InvalidField(error.getField(), error.getDefaultMessage())));
	}

	/** A parameter of the URL breaks a rule. */
	@Override
	protected ResponseEntity<Object> handleHandlerMethodValidationException(HandlerMethodValidationException exception,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		return invalid(exception, request, exception.getParameterValidationResults().stream()
			.flatMap(result -> result.getResolvableErrors().stream()
				.map(error -> new InvalidField(result.getMethodParameter().getParameterName(),
						error.getDefaultMessage()))));
	}

	/** A parameter of the URL is not even of the right type, such as page=x. */
	@Override
	protected ResponseEntity<Object> handleTypeMismatch(TypeMismatchException exception, HttpHeaders headers,
			HttpStatusCode status, WebRequest request) {
		if (exception instanceof MethodArgumentTypeMismatchException parameter) {
			return invalid(exception, request, Stream.of(new InvalidField(parameter.getName(), "Valor inválido")));
		}
		return super.handleTypeMismatch(exception, headers, status, request);
	}

	/** The body is broken or, when there is a path, a field of it has the wrong type. */
	@Override
	protected ResponseEntity<Object> handleHttpMessageNotReadable(HttpMessageNotReadableException exception,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		if (exception.getCause() instanceof DatabindException field && !field.getPath().isEmpty()) {
			var name = field.getPath().stream()
				.map(step -> step.getPropertyName() != null ? step.getPropertyName() : String.valueOf(step.getIndex()))
				.collect(Collectors.joining("."));
			return invalid(exception, request, Stream.of(new InvalidField(name, "Valor inválido")));
		}
		return super.handleHttpMessageNotReadable(exception, headers, status, request);
	}

	private ResponseEntity<Object> invalid(Exception exception, WebRequest request, Stream<InvalidField> errors) {
		var status = HttpStatus.UNPROCESSABLE_CONTENT;
		var problem = ProblemDetail.forStatusAndDetail(status, "Dados inválidos");
		problem.setProperty("errors", errors.toList());
		return handleExceptionInternal(exception, problem, new HttpHeaders(), status, request);
	}
}
