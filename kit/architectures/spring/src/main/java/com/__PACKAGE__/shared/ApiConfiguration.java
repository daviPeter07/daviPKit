package com.__PACKAGE__.shared;

import com.__PACKAGE__.ApiApplication;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.method.HandlerTypePredicate;
import org.springframework.web.servlet.config.annotation.PathMatchConfigurer;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Puts every controller of the project under /api. */
@Configuration
class ApiConfiguration implements WebMvcConfigurer {

	@Override
	public void configurePathMatch(PathMatchConfigurer paths) {
		paths.addPathPrefix("/api", HandlerTypePredicate.forBasePackageClass(ApiApplication.class));
	}
}
