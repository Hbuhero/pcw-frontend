# Phase 11 — breakdowns

**Decision:** update `apps.breakdowns`; retain incidents and repairs. Derive rental/item/plan from source work and replacements from assignment history instead of keeping duplicate authorities. Depends on phases 08–10; completes deferred incident FKs.

## Models

Both models inherit BaseModel; inherited fields are not repeated.

<!-- TODO: Integrate institution ownership, reads, write authorization and reference uniqueness with your institution implementation. -->

| Model | Business fields |
| --- | --- |
| `BreakdownIncident` | `reference: Text`, `equipment: FK`, `source_work_entry: unique FK WorkEntry`, `occurred_at: DateTime`, `description: Text`, `expected_category: FK WorkCategory`, `expected_extension_minutes_snapshot: Int`, `repair_status: OPEN/UNDER_REPAIR/REPAIRED`, `repair_completed_at: DateTime?`, `ready_for_work_at: DateTime?`, `unavailability: FK EquipmentUnavailability?`. |
| `RepairUpdate` | `breakdown: FK`, `performed_at: DateTime`, `resulting_status: OPEN/UNDER_REPAIR/REPAIRED`, `description: Text`, `cost_amount: Money?`, `currency: FK Currency(code)`. Append-only. |

Source equipment matches the work entry's assignment. Copy category/expected extensions from its plan when the incident is created and preserve them after plan corrections. Costs are nonnegative. State, repair completion and readiness obey incident chronology.

## Queries

`getBreakdownPageable(filters, pageable)`, `getBreakdown(uid)`, `getRepairUpdatePageable(breakdownUid, pageable)`, `getRepairUpdate(uid)` and `getEligibleBreakdownPageable(itemUid, workDate, pageable)`.

Filter equipment, rental, repair state, occurrence or replacement presence. Detail derives source relationships and displays independent repair, planned-work and replacement states. A repaired incident can still have an unfinished obligation eligible for resume.

## Mutations

| Mutation | Business inputs and behaviour |
| --- | --- |
| `saveBreakdown` | `uid?`, supplied incident fields. Create requires complete BREAKDOWN work input and delegates to the same atomic Work Log service used by saveWorkEntry: create source entry, incident, snapshots and block together. Update resolves the supplied UID, requires a reason and permits validated incident corrections only. Never create an incident without its source-work transaction. |
| `recordRepairUpdate` | `breakdownUid, performedAt, description, resultingStatus`; optional cost and required applicable currency. Append history and apply a supported transition atomically; immutable updates have no generic edit branch. |
| `markRepairCompleted` | `breakdownUid, completedAt, description`; append the corresponding update, mark REPAIRED, do not release automatically. |
| `markEquipmentReady` | `breakdownUid, readyAt, reason`; require repaired state, close only this incident's block and record readiness directly. |
| `reopenBreakdown` | `breakdownUid, reopenedAt, reason`; preserve original occurrence, restore open repair state, clear current readiness/completion and create a new block. Preserve prior blocks/repair records. |

Replacement commands belong to rentals. Follow shared permission, transaction and lock conventions. Repair costs do not automatically become customer charges. Do not use inherited deletion methods to discard incident or repair history.

## Conversion and review

Map RepairRecord costs/descriptions without guessing missing historical transitions. Remove captured expected-minute targets and old 480-minute limits from new writes. Preserve return-to-site milestones as history rather than another readiness authority.

Map affected shifts to actual entries. Legacy standalone incidents lack a required source: retain readable records/blocks pending reconciliation; do not create fictitious work. New v1 incidents originate in Work Log. Move old replacement pointers to assignment.breakdown and add deferred FKs after target tables exist. Review B failing while replacing A and readiness independent of work completion.
