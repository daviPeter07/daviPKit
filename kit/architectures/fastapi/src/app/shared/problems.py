from collections.abc import Mapping
from http import HTTPStatus
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

# They reach the screen, so they are in Portuguese. {x} comes from the rule.
MESSAGES = {
    "missing": "Preencha este campo",
    "string_too_short": "Use pelo menos {min_length} caracteres",
    "string_too_long": "Use no máximo {max_length} caracteres",
    "greater_than_equal": "Use {ge} ou mais",
    "less_than_equal": "Use {le} ou menos",
}


def add_problem_handlers(app: FastAPI) -> None:
    """
    Every error leaves the API as application/problem+json (RFC 9457). To answer
    one, raise HTTPException with the message that the person reads.
    """

    @app.exception_handler(HTTPException)
    def refused(_: Request, error: HTTPException) -> JSONResponse:
        return problem(error.status_code, str(error.detail), error.headers)

    @app.exception_handler(RequestValidationError)
    def invalid(_: Request, error: RequestValidationError) -> JSONResponse:
        # loc starts with where the value came from: body, query or path.
        errors = [
            {"field": ".".join(map(str, item["loc"][1:])), "message": message(item)}
            for item in error.errors()
            if item["type"] != "json_invalid"
        ]
        if not errors or not all(item["field"] for item in errors):
            return problem(400, "O corpo da requisição não é um JSON válido")
        return problem(422, "Dados inválidos", errors=errors)

    # The server also writes the error in the log.
    @app.exception_handler(Exception)
    def unexpected(_: Request, error: Exception) -> JSONResponse:
        return problem(500, "Erro inesperado")


def message(item: Mapping[str, Any]) -> str:
    """The message of an error of Pydantic. A rule with its own text raises ValueError."""
    rule = item.get("ctx", {})
    if item["type"] == "value_error":
        return str(rule["error"])
    if item["type"] == "string_too_short" and rule["min_length"] == 1:
        return MESSAGES["missing"]
    return MESSAGES.get(item["type"], "Valor inválido").format(**rule)


def problem(
    status: int, detail: str, headers: Mapping[str, str] | None = None, **extra: object
) -> JSONResponse:
    return JSONResponse(
        {"title": HTTPStatus(status).phrase, "status": status, "detail": detail, **extra},
        status_code=status,
        headers=headers,
        media_type="application/problem+json",
    )
