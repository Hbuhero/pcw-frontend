# Phase 10 — workdays

**Decision:** retain `apps.workdays`; replace rental-date WorkDay/root-shift writes with planned days and actual entries. Preserve old tables during conversion. Depends on phases 05, 07 and 09; breakdown/resume writes activate after phase 11.

## Models

Both models inherit BaseModel; inherited fields are not repeated.

<!-- TODO: Integrate institution ownership, query scoping and write authorization with your institution implementation. -->

| Model | Business fields |
| --- | --- |
| `PlannedWorkDay` | `rental_item: FK`, `planned_date: Date`, `category: FK WorkCategory`, `expected_extension_minutes: Int = 0`, `completed_at: DateTime?`, `completed_by: FK User?`. Unique item/planned date; completion fields paired. |
| `WorkEntry` | `planned_work_day: FK`, `assignment: FK EquipmentAssignment`, `operator: FK`, `work_date: Date`, `mode: NORMAL/BREAKDOWN/RESUME`, `actual_base_minutes: Int`, `actual_extension_minutes: Int = 0`, `resumes_breakdown: FK BreakdownIncident?`, `notes: Text?`, `voided_at: DateTime?`, `void_reason: Text?`, `correction_reason: Text?`. |

Minutes are nonnegative integers in 15-minute increments. No base-minute target or automatic category classification. Multiple contributions per item/date/operator are allowed. Plan owns obligation/category/completion; assignment identifies the physical performer.

## Queries

| Query | Purpose |
| --- | --- |
| `getPlannedWorkDayPageable(filters, pageable)` / `getPlannedWorkDay(uid)` | Obligations, category, explicit completion and contribution totals. |
| `getWorkEntryPageable(filters, pageable)` / `getWorkEntry(uid)` | Actual-date register/detail; filter rental/item, machine, operator and mode; expose originating planned date. |
| `getDailyWorkSummary(workDate)` / `getMissingWorkLogPageable(workDate, filters, pageable)` | Measured totals and missing original items counted once regardless of substitution. |
| `getWorkContinuationContext(breakdownUid)` | Shared plan, valid contributions, performer choices and completion state; no guessed remaining base hours. |

## Mutations

| Mutation | Business inputs and behaviour |
| --- | --- |
| `savePlannedWorkDay` | `uid?`, supplied plan fields. Create requires item/date/category; expected extensions default to zero. Update applies supplied category/expectation corrections with reason and invoice-lock checks. Work-entry creation may create the plan internally. |
| `saveWorkEntry` | `uid?`, supplied work fields. Create requires mode, actual date, operator, assignment and base minutes. NORMAL also requires item/category to create/use its plan. BREAKDOWN requires expected category/extensions, occurrence time and description; optional originating plan/preceding incident preserves resumed-work context. RESUME requires incident UID and reuses its plan. Update applies permitted corrections with reason; it cannot silently change entry mode or dependent incident relationships. |
| `completePlannedWorkDay` / `reopenPlannedWorkDay` | `uid`; reopening requires reason and respects financial locks. Completion is explicit; resumed save may request completePlan in the same transaction. |
| `voidWorkEntry` | `uid, reason`; retain the row but exclude its measured contribution. Source-incident voids require dependent-record reconciliation. |

## Rules

Normal/Resume require positive actual total; Breakdown permits zero and atomically records entry, incident and block. Multiple resumes and a further breakdown keep the same obligation. Existing plan category must agree unless explicitly corrected. Validate assignment/item/incident relationships and operator permission in owning services.

Reject accidental additions to completed plans unless explicitly reopened. Lock the rental, then the plan, for shared changes. Reject work before start or after actual completion except authorised historical correction; planned end alone is not actual completion. Date-only entries cannot prove intraday order; reject ambiguous handovers unless reviewed attribution establishes the facts.

Sum only non-voided actual base/extensions by actual date/machine/operator. Missing logs use historical effective dates rather than present ACTIVE state; nonworking/overrun rules remain gates. A resume contributes today's coverage while fulfilling an older obligation, without another category charge.

## Conversion and review

One legacy rental/day can map to several item-level plans. Preserve measurements/operators/assignments and proven continuation links. Combine base/extension rows only with proven attribution; DAY/NIGHT or actual hours cannot establish a new category. Keep ambiguous legacy records readable pending reconciliation and preserve ID mappings before retiring columns.

Keep FieldPaymentConfirmation historical/read-only until payment attribution is defined. Adapt query names and replace old create/update writes with the save contract. Review repeated resumes, two operators, further breakdowns, explicit completion and voids.
