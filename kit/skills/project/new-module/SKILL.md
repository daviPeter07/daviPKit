---
name: new-module
description: Adds a complete module to an existing system, from the table to the screen, following the way the project already works. Use when the user wants to add, create or build a module, CRUD, registration screen, resource or business area such as customers, products, orders or suppliers in a project that already has a backend or a frontend.
---

# Add a module

A module is one business area, complete: table, API, permissions, screen and tests. It has to look as if the person who wrote the rest of the project wrote it too.

## 1. Learn how this project does it

Before you ask or write anything:

1. Read the rules of the project (`AGENTS.md`, `.claude/rules`) and the ones that apply here.
2. Choose the existing module closest to the new one and read **all** of it: table, API, screen and tests.
3. Note its conventions: folders, names, validation, errors, permission, pagination, how the screen loads data, how the tests create data.

The existing module wins over your habits and over the examples of this skill. If the project does something that looks wrong, such as a route with no permission, do not copy it: tell the user.

If this is the first module, read the example of the framework:

- NestJS: `references/nest.md`
- Spring Boot: `references/spring.md`
- FastAPI: `references/fastapi.md`

## 2. Agree on what will be built

Fill in what you can from the request and the project. Then show a short plan and wait for the answer:

- **Fields**: name, type, required or not, unique or not.
- **Links** to other modules, and what happens when the other record goes away.
- **Rules**: states, limits, what cannot be done and when.
- **Who can** see, create, change and delete.
- **Screens**: columns of the list, filters, form.
- **Left out**: what the user might expect and you will not do now.

Mark what you assumed. Ask only what changes the table or a rule, and always with your suggestion. Skip the wait only if the user already gave all of this or told you to decide.

## 3. Build it, one layer at a time

Run the tests of each layer before you go to the next.

**Database**
- A new migration. Never edit an old one.
- Required columns, foreign keys, `UNIQUE` and `CHECK` for the rules that the database can protect.
- An index for each foreign key and for each filter and order of the list.
- `company_id` when the system serves more than one company, also inside the `UNIQUE`.

**API**
- List, get, create and update. Delete only if the plan says so. A record with financial or fiscal effect is canceled, not deleted.
- The list is paginated on the server, with a maximum size and an order that ends in `id`.
- Permission on every route, checked in the backend. If the project has no login yet, say that the routes are public.
- A record of another company answers 404.
- Validate the input at the edge. Business rules live in the service, not in the route or in the screen.
- What changes more than one table is in one transaction.
- A duplicate answers 409 with a message that the user understands. Rely on the `UNIQUE`: checking first and saving later fails when two requests arrive together.
- The list does not run one query per row.

**Screen**
- If the project has `components/kit`, build the screen with those pieces: they already do most of this list.
- The list keeps search, filters, page and page size in the URL, with the same names that the API uses.
- After a change, the list shows it: invalidate or reload what is in the cache.
- Four states: loading, empty (with the button to create the first one), error (with a way to try again) and with data.
- The form shows the error next to the field, including those that come from the API, and does not lose what was typed.
- The save button is disabled while it saves. Deleting asks for confirmation and names the record.
- Works on a phone and with the keyboard, and every field has a label.
- What the user cannot do does not appear. The backend still refuses it.
- Text in the language that the rest of the screens use. Money and dates in the format of the project.
- Add it to the menu.

## 4. Test the behavior

At least:

- Creates and finds the record in the list.
- Refuses each invalid field, and the duplicate.
- Each business rule, on its limit.
- A user without permission gets 403.
- A user of another company does not see, change or delete it.
- The screen shows the empty and the error states.

## 5. Finish

1. Apply all migrations to an empty database.
2. Run build, lint and **all** the tests, not only the new ones.
3. Start the system and use the module: create, search, edit, make a mistake on purpose, open it on a narrow screen.
4. Read your own diff. Remove what the plan did not ask for.
5. Fix what fails. Do not say that it is ready before everything passes.

Tell the user, in a few lines: what the module does, what you assumed, what was left out, and what you could not check.
