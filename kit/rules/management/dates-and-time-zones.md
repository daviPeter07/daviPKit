---
description: Dates and time zones. Store instants in UTC, keep calendar dates as dates.
---

# Dates and time zones

- An instant (created at, paid at) is stored in UTC: `TIMESTAMPTZ` in PostgreSQL, ISO 8601 with offset in JSON.
- A calendar date (due date, birth date) is a `DATE` and travels as `YYYY-MM-DD`. Do not turn it into a timestamp: it changes day when the time zone changes.
- Brazil has more than one time zone. Save the time zone of each company (`America/Manaus`, `America/Sao_Paulo`) and never assume the one of the server.
- "Today", "this month" and the closing of a day are calculated in the time zone of the company.
- Filter periods with a closed start and an open end: `>= start AND < next day`. Do not use `23:59:59`.
- Use the names of the IANA database, never a fixed offset such as `-03:00`.
- Define what adding one month to the 31st means before you generate installments.
- Get the current time from a clock that tests can replace.
- Show dates as `dd/MM/yyyy` in Brazilian Portuguese.

Test at 11 p.m. in Manaus, when it is already the next day in UTC.
