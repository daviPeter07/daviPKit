package com.__PACKAGE__.auth;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.HandlerExceptionResolver;
import org.springframework.web.util.WebUtils;

/** Tells Spring Security who owns the session of the cookie. */
class SessionFilter extends OncePerRequestFilter {

	private final Sessions sessions;

	private final HandlerExceptionResolver problems;

	SessionFilter(Sessions sessions, HandlerExceptionResolver problems) {
		this.sessions = sessions;
		this.problems = problems;
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
			throws ServletException, IOException {
		var cookie = WebUtils.getCookie(request, AuthController.SESSION_COOKIE);
		if (cookie != null) {
			try {
				sessions.findUser(cookie.getValue()).ifPresent(SessionFilter::signIn);
			}
			catch (RuntimeException exception) { // such as a database that is down
				problems.resolveException(request, response, null, exception);
				return;
			}
		}
		chain.doFilter(request, response);
	}

	private static void signIn(CurrentUser user) {
		var context = SecurityContextHolder.createEmptyContext();
		context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(user, null,
				AuthorityUtils.createAuthorityList(user.permissions())));
		SecurityContextHolder.setContext(context);
	}
}
