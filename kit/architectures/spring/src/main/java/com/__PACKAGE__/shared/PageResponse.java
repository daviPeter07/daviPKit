package com.__PACKAGE__.shared;

import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;

/** What every list answers. */
public record PageResponse<T>(List<T> items, int page, int pageSize, long total) {

	public static <E, T> PageResponse<T> of(Page<E> page, Function<E, T> toResponse) {
		return new PageResponse<>(page.map(toResponse).getContent(), page.getNumber() + 1, page.getSize(),
				page.getTotalElements());
	}
}
