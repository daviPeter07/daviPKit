---
description: CPF and CNPJ. Store as text without a mask, validate check digits, accept CNPJ with letters.
---

# CPF and CNPJ

- Store them as text (`VARCHAR(11)` and `VARCHAR(14)`), without a mask. A number type loses leading zeros and rejects letters.
- Since July 2026 a new CNPJ may have letters in its first 12 positions. The 2 check digits are always numbers. Old CNPJs are still valid, so accept both.
- To normalize, remove `.`, `/`, `-` and spaces, and turn letters into upper case. Do not strip everything that is not a digit from a CNPJ.
- Format: CPF `^\d{11}$`, CNPJ `^[0-9A-Z]{12}\d{2}$`.
- Validate the check digits in the backend, for both. Reject sequences of one repeated character, such as `11111111111`.
- CNPJ check digits: the value of each character is its ASCII code minus 48 (`0` is 0, `A` is 17). Multiply by the weights `5 4 3 2 9 8 7 6 5 4 3 2` for the first digit and `6 5 4 3 2 9 8 7 6 5 4 3 2` for the second. With `r` as the sum modulo 11, the digit is 0 when `r` is less than 2, otherwise `11 - r`.
- A valid number only means that it is well formed. It does not prove that the person or company exists.
- CPF is personal data. Mask it in lists (`***.456.789-**`), and never put it in URLs or logs.
- Uniqueness is per company in the system, and compares the normalized value.

Test with `12.ABC.345/01DE-35` (valid), `00.000.000/0001-91` (valid) and `12.ABC.345/01DE-36` (invalid).
