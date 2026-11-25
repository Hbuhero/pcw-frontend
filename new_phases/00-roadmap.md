# Backend implementation roadmap

Authority: [core database design](../docs/core-business-database-design.md), with the latest planning instructions taking precedence: use the existing `BaseModel`, leave institution integration as placeholders, prefix queries with `get`, and combine create/update mutations by optional `uid`. Existing backend source identifies migration differences; this is not an inspection of live data.

## App decisions and order

Each phase has one owning Django app. Keep app labels and migration histories. No existing business app needs complete removal: replace incompatible internals through staged migrations. Retain remaining file numbers so existing links stay valid. Removed planning phases do not instruct deletion of their existing backend apps.

| Phase | App | Decision and responsibility |
| --- | --- | --- |
| [01](01-core.md) | `core` | Reuse BaseModel, input helpers, response envelopes and transactions. |
| [05](05-business-settings.md) | `business_settings` | Retain currencies; add work categories. |
| [06](06-customers.md) | `customers` | Update reference operations and preserve archived history. |
| [07](07-operators.md) | `operators` | Update deactivation; keep contacts separate from login users. |
| [08](08-equipment.md) | `equipment` | Add rate history; retain assets and unavailability. |
| [09](09-rentals.md) | `rentals` | Update agreements/items and reuse combined assignments. |
| [10](10-workdays.md) | `workdays` | Replace root-shift internals with planned days and actual entries. |
| [11](11-breakdowns.md) | `breakdowns` | Update incidents/repairs; remove duplicate relationship authorities. |
| [12](12-maintenance.md) | `maintenance` | Add tasks with direct unavailability transitions. |
| [13](13-billing.md) | `billing` | Replace obsolete calculations; add invoices after financial decisions. |
| [14](14-payments.md) | `payments` | Retain cash accounts; add receipts after payment decisions. |
| [15](15-dashboard.md) | `dashboard` | Add read-only operational aggregates. |

Reuse existing platform apps and permissions. Generic workflow approval is unnecessary for v1 maintenance. Register new API apps through `config/modules.py` and installed-app settings; retain the composed schema.

## Shared model notation

Every concrete model in these plans inherits `apps.core.models.BaseModel`, including rate history, sequence records, invoice sources, billing claims and receipts. Reuse its integer primary key, public UUID `uid`, timestamps, actor fields, active/deleted flags and lifecycle methods. Model tables list only additional fields. Do not add another business base, redeclare inherited fields or convert primary keys.

`?` means nullable/optional; unmarked business model fields are required. `FK` means a protected foreign key. `DateTime` is timezone-aware; `Date` is a local business date. `Money` is exact `numeric(18,2)`; minute fields are integers. Actors come from trusted context. Append-only and finalised records do not gain public edit/delete operations merely by inheriting BaseModel.

<!-- TODO: Integrate institution ownership, query scoping, write authorization and related uniqueness constraints with your institution implementation. -->

## Query and mutation conventions

Use `get<Entity>Pageable(filters, pageable)` for lists/history and `get<Entity>(uid)` for one record without pagination. Other queries also start with `get`, such as `getEquipmentAvailability` and `getBillingPreview`. Use standard `Page` and `Response` envelopes; related summaries apply the same filters. Names below are target GraphQL contracts, not claims that they already exist.

Generic create/update uses one `save<Entity>(input)` mutation. Omitted `uid` selects create; a supplied nonempty `uid` selects update of that existing record. Unknown UID returns not found; explicit null/blank UID is invalid. The shared input contains optional `uid` and branch-specific fields: enforce create-required fields after selecting the branch with `Utils.empty_and_null_checker`. On update, modify only supplied fields; preserve omitted values and validate explicit null against the field contract. Delegate to separate typed create/update services with named arguments.

Keep lifecycle commands such as complete, cancel, archive and replace separate. Append-only history and posted money use dedicated recording commands without a generic edit branch. Do not add retry-key or optimistic-lock inputs to the shared API. The rental's `billing_revision` remains billing-specific provenance, not a shared model field or required mutation input. Return affected IDs for frontend refresh.

## Implementation and data conversion

1. Add tables/nullable fields and compatibility readers. Preserve data and migration files; do not reset an app to obtain a clean schema.
2. Backfill facts from evidence. Unknown category, agreement dates, source prices or attribution go to a reconciliation list; never infer them from actual-hour thresholds or today's catalogue. Preserve public IDs and existing keys.
3. Adapt services and GraphQL names/types/inputs to these conventions. Disable old writes that cannot preserve the new rules.
4. Add required/unique constraints after conversion. Switch consumers, then retire redundant writes and columns; keep unresolved historical records readable.

Rentals, workdays and breakdowns have circular references. Create base tables first; add incident links through dependency-ordered follow-up migrations in the app owning each field. Enable replacement/resume writes after phase 11. Receipts in phase 14 depend on invoices from phase 13; do not import nonexistent models prematurely.

Use one transaction lock order: equipment, rental, planned days, incidents, cash accounts, financial documents; order multiple rows of each kind by primary key. Resolve IDs first and revalidate after locking. All availability writers use this protocol. Billing-source edits and finalisation lock the rental so sources cannot change during calculation and issue.

## Remaining policy gates

| Decision | Affected behaviour |
| --- | --- |
| Category/night/extension prices, pooling/rounding and operator attribution | Authoritative billing calculations. Category reference hour ranges do not determine price automatically. |
| Partial billing, overrides and post-issue corrections | Invoice source allocation, finalisation and corrections. |
| Receipt allocation, overpayments, reversals/refunds | Receipt posting and balances. |
| Fixed-rental overruns, nonworking days and unfinished-work closure | Affected availability, missing-log and completion operations. |

Return clear blockers until these rules are agreed; do not reuse old backend guesses. Review scenarios describe later implementation work. Preparing this package does not run tests, migrations or validation commands.
