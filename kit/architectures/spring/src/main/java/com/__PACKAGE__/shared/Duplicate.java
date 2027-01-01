package com.__PACKAGE__.shared;

import org.hibernate.exception.ConstraintViolationException;
import org.hibernate.exception.ConstraintViolationException.ConstraintKind;
import org.springframework.dao.DataIntegrityViolationException;

public final class Duplicate {

	private Duplicate() {
	}

	/** Whether the database refused it because of a UNIQUE, and not for another reason. */
	public static boolean is(DataIntegrityViolationException exception) {
		return exception.getCause() instanceof ConstraintViolationException cause
				&& cause.getKind() == ConstraintKind.UNIQUE;
	}
}
