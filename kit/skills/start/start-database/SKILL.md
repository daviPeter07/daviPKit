---
name: start-database
description: Sets up PostgreSQL with Docker, connects the backend with Prisma, Spring Data JPA or SQLAlchemy, models the first tables with the user and creates the first migration. Use when the user wants to add, create or set up a database, model tables or start migrations in a NestJS, Spring Boot or FastAPI backend.
---

# Start the database

The result is a PostgreSQL that starts with one command, a first migration that the user approved, and tests that run on a disposable database.

## 1. Look first

- Find the backend and its framework. If there is none, tell the user that a backend comes first and offer to create it.
- If there is already a database, ORM or migrations, use what exists. Do not add a second one.

## 2. Model with the user

Tables are the hardest part to change later, so agree on them before you write code.

1. Ask what the system controls and who uses it, if that is not clear yet. One message, only what you really need.
2. Propose the smallest set of tables for the first feature. Show a table with name, columns, types and links, and below it the decisions that the user has to confirm.
3. Wait for the approval. Then write the models.

Rules for every table:

- Primary key `id UUID`, version 7, which keeps the order of creation.
- `created_at` and `updated_at` as `TIMESTAMPTZ`. Dates without a time are `DATE`.
- Money is `NUMERIC(14, 2)`, never floating point.
- `NOT NULL` by default. A column is optional only when "unknown" is a real situation.
- The database protects the rule: foreign keys, `UNIQUE` and `CHECK`, not only the code.
- An index for each foreign key and for each list that filters or orders.
- If more than one company will use the system, `company_id` in every business table from the start. Ask if you do not know.
- Names in English, `snake_case`, tables in the plural.

## 3. Start PostgreSQL

`compose.yaml`, in the folder of the backend:

```yaml
name: my-project   # the name of this project: without it, two projects with the same folder name share one database

services:
  postgres:
    image: postgres:18-alpine
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: app
      POSTGRES_DB: app
    ports:
      - "5432:5432"
    volumes:
      - postgres-data:/var/lib/postgresql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app"]
      interval: 2s
      timeout: 3s
      retries: 20

volumes:
  postgres-data:
```

Since PostgreSQL 18 the volume goes in `/var/lib/postgresql`, not in `/var/lib/postgresql/data`. If port 5432 is in use, change only the number on the left and the connection address.

```sh
docker compose up -d --wait
```

If Docker is not installed or not running, say so and stop here. Do not install another database.

## 4. Connect

Read only the file of the framework and follow it:

- NestJS: `references/prisma.md`
- Spring Boot: `references/jpa.md`
- FastAPI: `references/sqlalchemy.md`

## 5. Finish

1. Read the generated SQL of the first migration, line by line, before you apply it.
2. Make the health route also run `SELECT 1`, so that it fails when the database is down. Spring Boot does this by itself.
3. Tests use a disposable database (Testcontainers), never the development one.
4. Apply the migration to an empty database, run the tests and start the app.
5. Put the new variables in `.env.example`.

Tell the user: the tables that were created, the commands to start the database and to create a migration, and anything you could not check.

From here on, a migration that was already applied somewhere else is never edited. Create a new one.
