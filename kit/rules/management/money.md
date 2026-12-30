---
description: Money values. Never floating point, always with a defined rounding rule.
---

# Money

- Never store or calculate money with floating point (`float`, `double`, JavaScript `number` with decimals).
- In the database use `NUMERIC(14, 2)`, or an integer number of cents. Choose one for the whole system.
- In code use integer cents or a decimal type: `BigDecimal` in Java, `Decimal` in Python, a decimal library in TypeScript.
- In JSON send money as a string (`"1234.56"`) or as integer cents, and document which one.
- Round once, at the end, with an explicit mode. Do not round intermediate values.
- When you split a total into installments or items, the parts must add up to the total. Put the leftover cents on a defined part, such as the first installment.
- Save the price, discount and tax used in each sale. Never recalculate an old sale from the current price.
- Calculate totals in the backend. A total sent by the client is never trusted.
- Format as `R$ 1.234,56` only on the screen, with the `pt-BR` locale.

Test with values that do not divide evenly, such as R$ 100,00 in 3 installments.
