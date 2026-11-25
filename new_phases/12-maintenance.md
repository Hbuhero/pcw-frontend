# Phase 12 — maintenance

**Decision:** add `apps.maintenance`; no maintenance app was found. Tasks are separate from rental work and generic approvals. Depends on phases 08 and 11.

## Model

`MaintenanceTask(BaseModel)`: `reference: Text`, `equipment: FK`, `task_type: INSPECTION/SERVICE/REPAIR/OTHER`, `title: Text`, `due_date: Date`, `assignee_user: FK User?`, `notes: Text?`, `breakdown: FK BreakdownIncident?`, `status: SCHEDULED/IN_PROGRESS/COMPLETED/CANCELLED`, `started_at: DateTime?`, `completed_at: DateTime?`, `cancelled_at: DateTime?`, `cancellation_reason: Text?`, `performed_work: Text?`, `cost_amount: Money?`, `currency: FK Currency(code)`, `unavailability: unique FK EquipmentUnavailability?`.

<!-- TODO: Integrate institution ownership, staff eligibility, reads, write authorization and reference uniqueness with your institution implementation. -->

Linked incident/block concerns the task's equipment. Assignee is an eligible staff user, not an operator contact. Costs are nonnegative; metadata agrees with state; a started block has a strictly positive interval.

## Queries

`getMaintenanceTaskPageable(filters, pageable)`, `getMaintenanceTask(uid)` and `getMaintenanceSummary(filters)`. Filter equipment, assignee, type, state, due range or overdue. Overdue is derived from local due date/nonterminal state, not stored as another status.

## Mutations

| Mutation | Business inputs and behaviour |
| --- | --- |
| `saveMaintenanceTask` | `uid?`, supplied task fields. Create requires equipment/type/title/due date/currency, optional assignee/incident/notes; create SCHEDULED without a block. Update applies supplied scheduling/description changes, rejects terminal edits and equipment changes after start, and validates staff/incident eligibility. |
| `startMaintenance` | `uid, startedAt`; SCHEDULED → IN_PROGRESS; atomically create/link its block. |
| `completeMaintenance` | `uid, completedAt, performedWork`; optional cost. IN_PROGRESS → COMPLETED; atomically close only its block after its start. |
| `cancelMaintenance` | `uid, cancelledAt, reason`; SCHEDULED/IN_PROGRESS → CANCELLED; close its block only if started. |

## Rules and review

No release-decision field or review stage. Recalculate availability immediately after closing the task block; other breakdown blocks, holds and commitments remain effective. Another reason for unavailability needs its own explicit block.

Completion does not resolve a linked incident, fulfil customer work or end a replacement. Record a repair expense once on the task or repair update, never both. Preserve task history through existing BaseModel behaviour and application facilities; do not introduce another history subsystem.

Defer recurrence, meters, stock/procurement and attachments. Review cancellation before/after start and completion while another block remains active.
