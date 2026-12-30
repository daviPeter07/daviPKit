---
description: Lists and tables. Paginate, filter and sort on the server, with a maximum page size.
---

# Lists

- Every list endpoint is paginated on the server. Never return a whole table and filter it in the browser.
- Set a default page size (20) and a maximum (100), and enforce the maximum in the backend.
- Filter, search and sort in the database. Accept only a fixed list of fields to sort by.
- Always end the order with a unique column, such as `ORDER BY created_at DESC, id DESC`. Without it, rows repeat or vanish between pages.
- Return the items together with what the screen needs to paginate: page, page size and total.
- Use a cursor instead of page numbers for very large tables or infinite scroll.
- Create an index for each common combination of filter and order.
- Load related data in the same query or in one batch. A list must not run one query per row.
- Keep page, filters and order in the URL, so that the user can reload, go back and share the link.
- Totals shown above a list cover the whole filter, not only the current page.

Exports follow the same filters and run in the background when they are large.
