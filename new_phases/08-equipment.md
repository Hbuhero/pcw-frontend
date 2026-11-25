# Phase 08 — equipment

**Decision:** update `apps.equipment`; retain physical assets/unavailability and replace mutable catalogue price columns with rate history. Depends on phases 01 and 05. Integrate assignment and operational-block availability before enabling dependent writes.

## Models

All three models inherit BaseModel; inherited fields are not repeated.

<!-- TODO: Integrate institution ownership, query scoping, write authorization and equipment-code uniqueness with your institution implementation. -->

| Model | Business fields and constraints |
| --- | --- |
| `Equipment` | `code: Text`, `name: Text`, `description: Text?`, `archived_at: DateTime?`. Nonblank code/name; one physical machine per row. |
| `EquipmentRateHistory` | `equipment: FK`, `daily_rate: Money`, `currency: FK Currency(code)`, `effective_from: DateTime`, `effective_until: DateTime?`, `change_reason: Text`. Nonnegative amount; nonblank reason; nonoverlapping [from, until) intervals per machine. |
| `EquipmentUnavailability` | `equipment: FK`, `started_at: DateTime`, `ended_at: DateTime?`, `reason: Text`, `notes: Text?`. End strictly after start; independent blocks may overlap. |

## Queries

| Query | Purpose |
| --- | --- |
| `getEquipmentPageable(filters, pageable)` / `getEquipment(uid)` | Catalogue identity, effective price/source row and archive state; detail is not paginated. |
| `getEquipmentRateHistoryPageable(equipmentUid, pageable)` / `getEquipmentRateHistory(uid)` | Price intervals, currencies, reasons and inherited author fields. |
| `getEquipmentUnavailabilityPageable(equipmentUid, dateRange, pageable)` / `getEquipmentUnavailability(uid)` | Block history/detail with originating incident/task where available. |
| `getEquipmentAvailabilityPageable(from, until?, filters, pageable)` / `getEquipmentAvailability(equipmentUid, from, until?)` | Eligibility and distinct commitment, assignment, physical-hold and operational-block reasons. |

## Mutations

| Mutation | Business inputs and rule |
| --- | --- |
| `saveEquipment` | `uid?`, supplied identity fields. Create requires code/name; update applies supplied fields. Price changes use the dedicated history command. |
| `archiveEquipment` / `restoreEquipment` | `uid`; preserve references; archived equipment cannot enter new rentals/replacements. |
| `changeEquipmentRate` | `equipmentUid, amount, currencyCode, effectiveFrom, changeReason`, reviewed current rate UID if any. Lock equipment; verify the reviewed source, close its interval and insert a new price atomically. Historical price rows have no generic update branch. |
| `saveEquipmentUnavailability` | `uid?`, supplied manual-block fields. Create requires equipment/start/reason; update permits validated manual-block corrections only. Incident/task-owned blocks use their owning lifecycle commands. |
| `endEquipmentUnavailability` | `uid, endedAt, reason`; close only the selected manual block. |

## Rules and conversion

Historical rate amount/currency is immutable; controlled interval closure is allowed. Corrections insert a new price with a reason. Reject backdated/scheduled changes that invalidate established intervals or agreement provenance until reconciled. Use rate-row identity to detect a price change between display and submission.

Import each existing price with a documented opening timestamp/reason; do not claim today's price was valid since equipment creation. Existing agreement snapshots remain authoritative. Link historical sources only when proven, then retire duplicate equipment price/currency columns after consumers migrate.

Availability uses one shared selector and the roadmap lock order across all writers. The original remains committed while a substitute works; planned end does not prove physical release. Overrun policy remains a gate. Suitability requires authorised confirmation when equipment data cannot establish it. Review competing allocations, missing rates and closing one of several blocks.
