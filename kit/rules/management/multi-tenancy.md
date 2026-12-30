---
description: Data of several companies in one system. Every query is limited to the company of the session.
---

# Company isolation

Applies when more than one company uses the same system.

- Every table with business data has a required `company_id` with a foreign key.
- Every query filters by the company of the session. Apply it in one central place (repository, ORM extension or row-level security) instead of trusting each query to remember.
- The company comes from the session, never from the request.
- Uniqueness is per company: `UNIQUE (company_id, code)`, not `UNIQUE (code)`.
- Start the indexes used in lists with `company_id`.
- When a record points to another, confirm that both belong to the same company.
- Cache keys, file paths, background jobs and exports carry the company too.
- An administrative query that crosses companies is a separate, explicit and logged function.

Test it with two companies: a user of company A must not read, list, change or delete anything of company B.
