---
description: How to write tests. Test behavior, not implementation.
paths:
  - "**/*.spec.*"
  - "**/*.test.*"
  - "**/*_test.go"
  - "**/test_*.py"
  - "**/*Test.java"
  - "**/tests/**"
---

# Test behavior

- Test what a caller can observe: returned values, saved data, HTTP responses, what the user sees. A refactor that keeps the behavior must not break a test.
- Cover the business rule, its limits and its failures. Skip tests for getters, framework code and constants.
- For a bug fix, first write a test that fails because of the bug.
- Use a real database in tests that involve queries. Mock only what you do not control, such as payment gateways, e-mail and the clock.
- Each test creates its own data and passes alone and in any order.
- Name the test after the behavior: `rejects an order with no items`, not `test create 2`.
- Never delete, skip or loosen a failing test to make the suite pass. Fix the cause, or report it.

Run the tests before you say that a change works.
