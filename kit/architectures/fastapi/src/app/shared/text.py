import unicodedata


def normalize(text: str) -> str:
    """ "Açúcar" → "acucar". To search and order without caring about accents and case."""
    decomposed = unicodedata.normalize("NFD", text)
    return "".join(
        char for char in decomposed if not unicodedata.category(char).startswith("M")
    ).lower()
