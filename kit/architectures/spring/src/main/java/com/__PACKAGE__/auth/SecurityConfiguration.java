package com.__PACKAGE__.auth;

import com.__PACKAGE__.ApiApplication;
import jakarta.servlet.DispatcherType;
import java.util.Collection;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.CsrfConfigurer;
import org.springframework.security.config.annotation.web.configurers.LogoutConfigurer;
import org.springframework.security.config.annotation.web.configurers.RequestCacheConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerExceptionResolver;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/** Every route needs a session, except these. What each user may do is in @PreAuthorize. */
@Configuration
@ConditionalOnWebApplication
@EnableMethodSecurity
class SecurityConfiguration {

	private static final String[] PUBLIC = { "/health", "/api/auth/login", "/api/auth/logout" };

	@Bean
	SecurityFilterChain security(HttpSecurity http, Sessions sessions,
			@Qualifier("handlerExceptionResolver") HandlerExceptionResolver problems) {
		return http
			// The cookie is SameSite=Lax and the API only takes JSON, so a form of
			// another site cannot act as the user.
			.csrf(CsrfConfigurer::disable)
			.logout(LogoutConfigurer::disable)
			.requestCache(RequestCacheConfigurer::disable)
			.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
			.addFilterBefore(new SessionFilter(sessions, problems), AnonymousAuthenticationFilter.class)
			.authorizeHttpRequests(requests -> requests.dispatcherTypeMatchers(DispatcherType.ERROR)
				.permitAll()
				.requestMatchers(PUBLIC)
				.permitAll()
				.anyRequest()
				.authenticated())
			// ProblemHandler writes these errors too.
			.exceptionHandling(errors -> errors
				.authenticationEntryPoint(
						(request, response, exception) -> problems.resolveException(request, response, null, exception))
				.accessDeniedHandler(
						(request, response, exception) -> problems.resolveException(request, response, null, exception)))
			.build();
	}

	/** A route that forgot @PreAuthorize would be open to every user, so the API does not even start. */
	@Bean
	RouteCheck routeCheck(@Qualifier("requestMappingHandlerMapping") RequestMappingHandlerMapping routes) {
		return new RouteCheck(routes.getHandlerMethods().values());
	}

	static class RouteCheck {

		RouteCheck(Collection<HandlerMethod> routes) {
			var forgotten = routes.stream()
				.filter(route -> route.getBeanType().getName().startsWith(ApiApplication.class.getPackageName() + "."))
				.filter(route -> !AnnotatedElementUtils.hasAnnotation(route.getMethod(), PreAuthorize.class)
						&& !AnnotatedElementUtils.hasAnnotation(route.getBeanType(), PreAuthorize.class))
				.map(HandlerMethod::getShortLogMessage)
				.toList();
			if (!forgotten.isEmpty()) {
				throw new IllegalStateException("Routes without @PreAuthorize: " + forgotten);
			}
		}
	}
}
