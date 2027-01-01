package com.__PACKAGE__.shared;

import java.text.Normalizer;
import java.util.Locale;

public final class Text {

	private Text() {
	}

	/** "Açúcar" → "acucar". To search and order without caring about accents and case. */
	public static String normalize(String text) {
		return Normalizer.normalize(text, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
	}

	/** Without spaces around it. What was not sent stays null, for the validation to see. */
	public static String strip(String text) {
		return text == null ? null : text.strip();
	}
}
