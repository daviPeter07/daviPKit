---
description: History of changes. Record who changed what and when, and do not erase business records.
---

# Audit trail

- Business tables have `created_at`, `updated_at`, `created_by` and `updated_by`, filled in by the backend.
- For sensitive actions (price, stock, payment, permission, cancellation, deletion) save a history entry: who, when, which record, action, old value and new value.
- Save the history entry in the same transaction as the change.
- History is append-only. No screen or endpoint edits or deletes it.
- Do not delete records that have financial or fiscal effect. Cancel them, with a reason, and keep the original.
- For other records, choose between real deletion and an `archived_at` column by what the business needs. Do not add soft delete to every table.
- Correct stock and balances with a new adjustment entry. Never overwrite the current number without a trace.
- Never write passwords, tokens or full card numbers in the history or in logs.
