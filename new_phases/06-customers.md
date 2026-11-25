# Phase 06 — customers

**Decision:** update `apps.customers`; retain Customer, contact fields and archival. Depends on phase 01.

## Model

`Customer(BaseModel)`: `name: Text`, `phone: Text?`, `email: Text?`, `address: Text?`, `identification_reference: Text?`, `archived_at: DateTime?`.

<!-- TODO: Integrate institution ownership, reads and write authorization with your institution implementation. -->

Require a trimmed nonblank name. Names/contact values are not unique. Rentals protect their customer reference; issued invoice snapshots do not follow later contact edits.

## Queries

| Query | Purpose |
| --- | --- |
| `getCustomer(uid)` | One identity/contact record without pagination. |
| `getCustomerPageable(filters, pageable)` | Search name/contact; exclude archived customers by default; return possible duplicates without automatic merging. |

Rental/invoice tabs use their owning apps' get queries; customer visibility does not grant financial visibility.

## Mutations

| Mutation | Business inputs and rule |
| --- | --- |
| `saveCustomer` | `uid?`, supplied customer fields. Create requires name; update modifies only supplied fields. Validate contacts using shared helpers; no mandatory contact method without a business rule. |
| `archiveCustomer` | `uid`; prevent new agreements, preserve historical reads. |
| `restoreCustomer` | `uid`; restore selection eligibility when allowed. |

## Conversion and review

Preserve IDs and archival timestamps. Keep BaseModel flag handling consistent with explicit archive semantics; do not hide referenced history or hard-delete customers. Review inline creation followed by rental creation, duplicate names and partial contact updates.
