# Core business database design

Status: proposed relational design based on the current frontend and implementation plans. This is a backend design reference, not a description of an inspected database or a migration script.

## Scope and conventions

Use PostgreSQL with ordinary relational tables. Reuse existing institution, user and access-control models. The frontend's generic store-item cache is a state-management mechanism; business records should have their own database tables.

| Concern | Recommendation |
| --- | --- |
| Identity | One UUID primary key per record, exposed as `uid` in the API. Keep human-readable references separate. |
| Ownership | Every institution-owned record carries `institution_id`. Validate ownership in writes and scope every read. Use composite foreign keys with institution IDs where needed to enforce ownership consistency. Descendant viewing never implies descendant write access. |
| Audit | Mutable business records have `created_at`, `updated_at`, `created_by`, `updated_by` and a positive integer `version`. User references point to the existing identity system. |
| Money | Use `numeric(18,2)` for the current amount precision and a currency foreign key. Validate permitted decimal places against the currency; use decimal arithmetic through the API. PostgreSQL recommends exact `numeric` for monetary values. [Numeric types](https://www.postgresql.org/docs/current/datatype-numeric.html). |
| Dates | Rental/work/due dates use `date`. Events and assignment boundaries use `timestamptz`. Calculate business dates in `Africa/Dar_es_Salaam`; retain the institution timezone separately because `timestamptz` stores an instant, not the original timezone. [Date/time types](https://www.postgresql.org/docs/current/datatype-datetime.html). |
| Duration | Store integer minutes. Current entry inputs use 15-minute increments. Base and actual extension minutes remain separate. |
| States and categories | Use constrained text values for lifecycle states. Store work categories and their configurable reference hour ranges in `work_category`. |
| Retention | Archive reference records and restrict deletion of referenced business records. Preserve historical agreements, work, assignments and financial documents. |

In the tables below, `?` means nullable, `→` identifies a foreign key, and shared identity/scope/audit columns are omitted. Reference names and equipment codes are normally joined from their master records; retain snapshots only where historical contractual or financial meaning requires them.

## 1. Reference records

| Table | Business columns | Main constraints |
| --- | --- | --- |
| `customer` | `name`, `phone?`, `email?`, `address?`, `identification_reference?`, `archived_at?` | Nonblank name. Names, phone numbers and email addresses are not assumed unique. |
| `equipment` | `code`, `name`, `description?`, `archived_at?` | Unique `(institution_id, code)`. Each row is one physical machine; catalogue prices are held in rate history. |
| `equipment_rate_history` | `equipment_id → equipment`, `daily_rate`, `currency_code → currency`, `effective_from`, `effective_until?`, `change_reason` | Nonnegative rate; nonblank change reason; end after start when present. Rate intervals for one equipment cannot overlap. |
| `operator` | `name`, `phone?`, `deactivated_at?` | Nonblank name. An operator is a business contact, not automatically a login user. Active state is derived from deactivation. |
| `currency` | `code` as primary key, `name`, `symbol?`, `decimal_places`, `active` | Three uppercase letters for the current ISO currency codes. Reuse the existing currency catalogue. |
| `work_category` | `code`, `name`, `minimum_base_minutes?`, `maximum_base_minutes?`, `archived_at?` | Unique `(institution_id, code)`; nonblank code/name; nonnegative integer bounds, with maximum greater than minimum when both are supplied. |

Keep equipment catalogue rates separate from agreed rental rates. Each `equipment_rate_history` row records a real price, currency, effective interval and reason; shared audit fields identify who recorded it and when. Intervals use `[start, end)`. Changing a price closes the preceding interval and inserts a new row in one transaction while locking the equipment. Preserve historical rows and amounts; corrections require a reason and an audit event. Closing an interval must not rewrite the price or currency of that row. An equipment without an effective rate has an unresolved catalogue price, not a zero price.

At rental creation, select the rate effective at agreement creation, copy its amount/currency into the rental item and retain its history-row foreign key. Future rental start dates do not automatically select future prices. The create request identifies the source rate row the user reviewed; reject a stale selection if the effective rate has changed. Current catalogue prices are queried from history, rather than duplicated on `equipment`; no separate `rate_version` or `source_rate_version` counter is needed.

Seed `work_category` with `HALF_DAY`, `FULL_DAY` and `DAY_NIGHT` as data records. Store any approved reference hour ranges as integer minutes in this table, using inclusive minimum and exclusive maximum bounds. Leave bounds null until the business supplies them; do not invent four/eight-hour thresholds. These ranges describe categories for reference, not entry validity or automatic classification: a selected Full day can still have three actual hours. They are not per-plan work targets and do not calculate remaining work or completion. Referenced category codes, meanings and bounds are preserved; archive a definition and create a new one when those semantics change. Display-name corrections are audited. Archived categories remain readable on historical plans but are excluded from new selections.

## 2. Rental agreement

| Table | Business columns | Main constraints |
| --- | --- | --- |
| `rental` | `reference`, `customer_id → customer`, `site_name`, `site_address?`, `period_type`, `start_date`, `planned_end_date?`, `status`, `operator_payment_mode`, `notes?`, `completed_on?`, `completed_at?`, `cancelled_at?`, `cancellation_reason?`, `billing_revision` | Unique `(institution_id, reference)`; required customer/site; at least one item, enforced by the create command. |
| `rental_item` | `rental_id → rental`, `original_equipment_id → equipment`, `agreed_daily_rate?`, `currency_code → currency`, `source_rate_id? → equipment_rate_history` | Unique `(rental_id, original_equipment_id)`; nonnegative snapshot when known; source rate must belong to the original equipment and institution. The original equipment and established agreed terms are preserved after work begins. |

`period_type`: `OPEN_ENDED`, `FIXED`. A fixed agreement requires `planned_end_date >= start_date`; an open-ended agreement has no planned end. Keep the planned end separate from actual completion. Passing the planned end date does not complete a rental or release equipment automatically.

`status`: `ACTIVE`, `COMPLETED`, `CANCELLED`. Completion requires `completed_on >= start_date` and a completion timestamp. Cancellation requires a reason. V1 completes the agreement as a whole; add independent item completion only if that older API behaviour is retained.

`operator_payment_mode`: `THROUGH_COMPANY`, `PAID_ON_SITE`, once per rental. Existing API names `OFFICE_COLLECTION` and `FIELD_DIRECT` need explicit mapping; do not maintain two independent payment-mode fields.

A missing agreed rate is an explicit unresolved price, never zero; its source rate may be null. It blocks final billing until authorised pricing is recorded with an audit reason and a billing-revision increment. When using a catalogue rate, preserve its source row and copy its amount/currency; a later catalogue change never changes the agreement. An authorised price agreed independently of the catalogue retains its own snapshot and audit explanation. Snapshot any additional category/night/extension rates only after those pricing rules are confirmed.

## 3. Physical equipment assignments

For v1, use one `equipment_assignment` table for both original and substitute performers. Each row represents one physical machine fulfilling a rental item during an interval; replacement context is recorded on the same row. This gives every work entry one assignment foreign key and keeps performer history and interval rules in one place.

| Column | Meaning |
| --- | --- |
| `rental_item_id → rental_item` | Stable contractual item being fulfilled. |
| `equipment_id → equipment` | Physical machine assigned to perform the work. |
| `breakdown_id? → breakdown` | Source incident for a substitute assignment. |
| `replaces_assignment_id? → equipment_assignment` | Previous assignment at a reviewed handover. |
| `effective_from`, `effective_until?` | Performer interval, interpreted as `[start, end)`. Null end means ongoing. |
| `equipment_released_at?` | Physical release event; distinct from ending the performer interval. |
| `reason?`, `end_notes?` | Assignment and handover explanation; authors come from audit fields. |

Create the original assignment with the rental. Substitution closes the previous performer interval and opens the next in one transaction. Returning to the original creates a new interval; it never rewrites the previous substitute row. Ending an interval does not imply physical release or repair resolution.

Enforce `effective_until > effective_from` when present. Within an item, performer intervals cannot overlap. A substitute differs from both the original contracted machine and the machine that failed. Its source breakdown must belong to the same item.

Availability checks must cover **both** original-equipment rental commitments and substitute intervals, plus unreleased physical holds and operational blocks. The original remains committed while a substitute performs its rental obligation. An open-ended commitment has no assumed release date.

Prevent conflicts transactionally: lock affected equipment rows in a consistent ID order, check commitments across rentals and substitutions, then write the handover. A partial unique index for ongoing assignments alone cannot prevent backdated overlap or conflicts across these sources.

## 4. Planned work and actual entries

| Table | Business columns | Main constraints |
| --- | --- | --- |
| `planned_work_day` | `rental_item_id → rental_item`, `planned_date`, `category_id → work_category`, `expected_extension_minutes`, `completed_at?`, `completed_by?` | Unique `(rental_item_id, planned_date)` for v1; category belongs to the same institution; nonnegative expected extension minutes. Completion is explicit. |
| `work_entry` | `planned_work_day_id → planned_work_day`, `assignment_id → equipment_assignment`, `operator_id → operator`, `work_date`, `mode`, `actual_base_minutes`, `actual_extension_minutes`, `resumes_breakdown_id? → breakdown`, `notes?`, `voided_at?`, `void_reason?` | Nonnegative integer minutes in current 15-minute increments. Multiple entries per item/date/operator are allowed. |

Keep these two tables for v1: a planned day owns one work obligation, selected category, expected extensions and completion state; its work entries record the actual contributions across dates, machines and operators. Normal mode creates or uses the relevant plan; Resume uses the originating plan even on another date. The category is a foreign key to `work_category`, never inferred from actual hours. No per-plan base-minute target is stored, and category reference ranges do not supply one. Completion remains explicit rather than calculated from hours. The first entry may create its plan in the same command; a separate advance-planning workflow is not required.

`mode`: `NORMAL`, `BREAKDOWN`, `RESUME`. Normal and Resume require positive actual total; Breakdown permits zero. Resume requires an incident belonging to the same plan. A breakdown during continued work retains that plan and its original rental item.

The assignment identifies the actual machine permanently; expose its equipment ID on work-entry API responses. An assignment's equipment identity cannot change after entries reference it. Validate that the assignment, plan and entry all concern the same rental item. One entry attributes one operator's measured contribution; two operators require distinct contributions, without duplicating the plan or its billable category.

Assignment boundaries have times, but the current work form records only a date. For v1, reject an ambiguous same-day handover involving existing date-only entries unless reviewed corrections establish attribution. Exact intraday validation requires actual work start/end times; do not infer those from duration.

Actual utilisation is `SUM(actual_base_minutes + actual_extension_minutes)` over non-voided entries, grouped by the assignment's physical equipment. Expected minutes never enter this sum. Corrections/voiding require a reason, audit history and invoice-lock checks. Missing logs are calculated from eligible rental items for a work date, counting each original item once, regardless of substitution.

## 5. Breakdowns, repairs and availability

| Table | Business columns | Main constraints |
| --- | --- | --- |
| `breakdown` | `reference`, `equipment_id → equipment`, `source_work_entry_id → work_entry`, `occurred_at`, `description`, `expected_category_id → work_category`, `expected_extension_minutes_snapshot`, `repair_status`, `repair_completed_at?`, `ready_for_work_at?`, `unavailability_id? → equipment_unavailability` | Unique reference per institution; unique source entry for the current Work Log-originated flow. Affected equipment must match the source entry's assignment; expected category must match the source plan at incident creation. |
| `repair_update` | `breakdown_id → breakdown`, `performed_at`, `resulting_status`, `description`, `cost_amount?`, `currency_code → currency` | Append-only updates; nonnegative optional operational cost. Corrections retain an audit record and reason. |
| `equipment_unavailability` | `equipment_id → equipment`, `started_at`, `ended_at?`, `reason`, `notes?` | End after start when present. Overlapping blocks are allowed because a machine may have several independent reasons for unavailability. |

`repair_status`: `OPEN`, `UNDER_REPAIR`, `REPAIRED`. Resolve or reopen through explicit commands with a reason and repair history. Repair completion and release for work are separate facts; the preview's `repairReady` boolean should be a projection of the relevant release condition.

Create the interrupted work entry, incident, expected-category reference, expected-extension snapshot and associated operational block atomically. The incident preserves its category reference even if an authorised later correction changes the source plan; referenced category definitions retain their historical meaning. The rental item and planned day are reached through the source entry rather than maintained as unrelated foreign keys. A failed substitute produces a new incident against that physical machine while retaining the same contractual item.

Closing one availability block does not close other blocks. A release command evaluates all remaining blocks and physical holds before declaring equipment assignable. Scheduled maintenance alone does not imply the machine is already unavailable.

## 6. Maintenance

| Table | Business columns | Main constraints |
| --- | --- | --- |
| `maintenance_task` | `reference`, `equipment_id → equipment`, `task_type`, `title`, `due_date`, `assignee_user_id? → existing user/staff`, `notes?`, `breakdown_id? → breakdown`, `status`, `started_at?`, `completed_at?`, `cancelled_at?`, `cancellation_reason?`, `performed_work?`, `cost_amount?`, `currency_code → currency`, `unavailability_id? → equipment_unavailability` | Unique reference per institution; linked incident and availability block must affect the same equipment; maintenance block belongs to this task only; assignee must belong to the authorised staff scope. |

`task_type`: `INSPECTION`, `SERVICE`, `REPAIR`, `OTHER`. States are `SCHEDULED → IN_PROGRESS → COMPLETED`; Scheduled/In progress may become `CANCELLED` with a reason. Completion requires performed work and a timestamp at or after start. Overdue is derived from due date and state in the institution's timezone.

Keep maintenance unavailability direct for v1. Scheduling creates no block. Starting a task creates and links its own `equipment_unavailability` block atomically with the state change. Completing or cancelling a started task closes only that task's block at the transition timestamp, in the same transaction. Cancelling an unstarted task has no block to close. If another reason must keep the machine unavailable, retain a separate explicit block with that reason. There is no release-review request or `release_decision` field.

Closing a maintenance block does not close a breakdown block, release a physical hold, end a replacement or fulfil customer work. Availability is recalculated from remaining blocks and commitments immediately, without a review stage. Completion does not resolve a breakdown. Record a given repair expense once, on either the task or repair update, rather than copying it into both cost totals.

Calendar scheduling is sufficient for v1. Defer recurrence, meters, inventory, procurement and attachments.

## 7. Billing boundary — policy still required

Invoices remain a planned frontend area. Reserve these records, but finalise their detailed schema only after the pricing and receipt decisions below are settled:

| Record | Minimum responsibility |
| --- | --- |
| `invoice` | Rental, document reference/currency, source billing revision, calculation-policy version, draft/finalisation state, computed equipment amount, separately identified operator amount, authorised override amount/reason/actor, finalisation timestamp and customer/agreement snapshot. |
| `invoice_line` | Invoice, original rental item, charge component, source planned-work references, calculated quantity/rate/amount and reproducible calculation inputs. Continuations fulfil existing source work. |
| `receipt` | Invoice, cash account, received timestamp, positive amount/currency, external reference and any confirmed equipment/operator allocation. Paid-on-site operator money is not a company receipt. |

Finalisation must preserve calculation inputs, line/source attribution and agreed rates so later work corrections cannot change the issued document. Validate source revisions and previously billed work inside the finalisation transaction. Resolve changes through an authorised correction process.

Still required: category/day-night prices; extension pooling and rounding; operator attribution and fund collection; partial-period invoicing; overpayment representation; post-finalisation corrections. These decisions are not supplied by actual hours or substitute catalogue prices. Do not invent tax, discount or accounting-ledger rules.

## 8. Integrity, history and indexes

Use database `NOT NULL`, foreign keys, unique constraints and row-level `CHECK` constraints for local invariants. Cross-record ownership, chronology and availability require composite foreign keys and transactional validation; a PostgreSQL `CHECK` cannot safely validate other rows. [Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html).

Keep one append-only `business_event` audit table for meaningful changes: institution, entity type/ID, actor, action, event timestamp, reason and changed values. It supports maintenance history, work corrections and lifecycle changes; it is not the source of current business state. Its generic target is an audit reference, while operational relationships use real foreign keys.

Persist command retries in a small `command_receipt` table: institution, command name, idempotency key, request hash and stored result reference/response. A unique key on `(institution_id, command_name, idempotency_key)` prevents duplicate retries; reject reuse with different input. Commit the command receipt and business changes together. Require expected versions on updates and increment `billing_revision` whenever billing-relevant rental/work facts change.

Start with indexes for actual access paths:

- Foreign keys used for joins and parent-history lookups; primary/unique constraints already supply their own indexes.
- Rate history: `(institution_id, equipment_id, effective_from)` for effective-price and price-history queries.
- Rentals: `(institution_id, status, start_date)` and `(institution_id, customer_id, start_date)`.
- Assignments: `(institution_id, equipment_id, effective_from)` and `(rental_item_id, effective_from)`.
- Work: `(institution_id, work_date)`, `(planned_work_day_id, work_date)` and `assignment_id`.
- Breakdowns: `(institution_id, repair_status, occurred_at)` and `(equipment_id, occurred_at)`.
- Maintenance: `(institution_id, status, due_date)` and `(equipment_id, due_date)`.
- Availability blocks: `(equipment_id, started_at)`; add a partial index for rows with no end if query volume warrants it.

Dashboard totals, current replacement labels, missing-log counts, overdue flags and availability summaries are query results. Store them separately only after measured performance warrants a rebuildable projection.

## Alignment with the frontend

- [Rental models](../src/app/store/entities/rental/rental.model.ts) provide the agreement and rate-snapshot shape. This design separates planned end from actual completion and replaces preview rate-version counters with rate-history IDs; pickers must return the effective rate-row ID for stale-selection checks.
- [Work Log models](../src/app/store/entities/work-log/work-log.model.ts) currently embed incident, assignment and repair arrays. Those become related rows; a shared planned day replaces duplicated continuation-completion flags.
- Work-category pickers load `work_category` records and submit category IDs. Seed codes preserve current labels, while configurable reference hour ranges remain data rather than hardcoded thresholds or automatic classification rules.
- [Existing rental contracts](../src/app/pcw/interfaces/rentals.interfaces.ts) already name `EquipmentAssignment`. Reuse that concept; map older API names at the boundary.
- Existing [WorkDay/WorkShift contracts](../src/app/pcw/interfaces/workdays.interfaces.ts) can retain their names. Adapt their relationships to these semantics rather than adding duplicate work tables; preserve readable legacy shift types.
- [Maintenance models](../src/app/store/entities/maintenance/maintenance.model.ts) map to tasks and business events; replace preview assignee IDs with scoped staff/user references and remove the preview release-review decision in favour of the direct block lifecycle above.
- The [roadmap](../.codex/new-implementation-phases/00-implementation-roadmap.md), [Work Log plan](../.codex/new-implementation-phases/05-work-log.md) and [invoice plan](../.codex/new-implementation-phases/08-invoices.md) supply the business rules and unresolved financial decisions. This document records the newer v1 decisions for rate history, category records and direct maintenance unavailability where older plans or frontend previews differ.

Example: original A performs 3 base hours; substitute B later performs 5 base hours and 2 extension hours against the same planned day. Store two work entries and their respective assignments. Utilisation is A = 180 minutes, B = 420 minutes, total = 600 minutes. The original rental item remains the billing source; planned-work completion, A's repair and B's assignment closure are independent actions.
