# Phase 09 — rentals

**Decision:** update `apps.rentals`; retain Rental, RentalItem, EquipmentAssignment and readable-number allocation. Retire independent item-completion/default-operator writes for v1. Depends on phases 06–08; work/completion and incident-linked commands activate after phases 10–11.

## Models

Every model below inherits BaseModel, including the internal number sequence.

<!-- TODO: Integrate institution ownership, reads, write authorization and reference/sequence uniqueness with your institution implementation. -->

| Model | Business fields |
| --- | --- |
| `Rental` | `reference: Text`, `customer: FK`, `site_name: Text`, `site_address: Text?`, `period_type: OPEN_ENDED/FIXED`, `start_date: Date`, `planned_end_date: Date?`, `status: ACTIVE/COMPLETED/CANCELLED`, `operator_payment_mode: THROUGH_COMPANY/PAID_ON_SITE`, `notes: Text?`, `completed_on: Date?`, `completed_at: DateTime?`, `cancelled_at: DateTime?`, `cancellation_reason: Text?`, `billing_revision: Int = 1`. |
| `RentalItem` | `rental: FK`, `original_equipment: FK`, `agreed_daily_rate: Money?`, `currency: FK Currency(code)`, `source_rate: FK EquipmentRateHistory?`. Unique rental/original equipment. |
| `EquipmentAssignment` | `rental_item: FK`, `equipment: FK`, `breakdown: FK BreakdownIncident?`, `replaces_assignment: FK self?`, `effective_from: DateTime`, `effective_until: DateTime?`, `equipment_released_at: DateTime?`, `reason: Text?`, `end_notes: Text?`. |
| `RentalNumberSequence` | `key: Text`, `next_value: positive Int`. Allocate references transactionally. |

Fixed end is required and at/after start; open-ended has no planned end. Completion/cancellation metadata must agree with status. Performer intervals cannot overlap within an item. Release cannot precede interval end. Replacement links stay within the same item and cannot cycle.

## Queries

| Query | Purpose |
| --- | --- |
| `getRentalPageable(filters, pageable)` / `getRental(uid)` | Register/detail; search reference/customer/site/equipment and filter customer, state, period or overlap. |
| `getRentalItemPageable(rentalUid, pageable)` / `getRentalItem(uid)` | Contracted equipment, agreed prices and provenance. |
| `getEquipmentAssignmentPageable(itemUid, pageable)` / `getEquipmentAssignment(uid)` | Original/substitute performer intervals and physical-release history. |
| `getRentalSummary(filters)` / `getRentalCompletionReview(uid, completedOn)` | Counts and precise closure blockers. Billing readiness comes from phase 13. |

## Mutations

| Mutation | Business inputs and behaviour |
| --- | --- |
| `saveRental` | `uid?`, supplied agreement fields. Create requires customer/site/period/start/payment mode/nonempty unique equipment items, plus fixed end when applicable. Items supply equipment UID, reviewed rate UID if available and currency. Snapshot effective prices and create original assignments atomically. Update changes supplied metadata only; post-work terms changes require the agreement-correction policy. |
| `setRentalItemPrice` | `itemUid, amount, currencyCode, reason`, optional proven source. Resolve missing price; preserve source and increment billing revision. Established-price corrections require the separate policy. |
| `replaceRentalEquipment` | `itemUid, currentAssignmentUid, breakdownUid, replacementEquipmentUid, effectiveAt, reason`; close current interval and open the substitute atomically without changing agreed prices. |
| `endRentalReplacement` | `assignmentUid, effectiveAt, endNotes, returnToOriginal`. A return explicitly creates the original's next interval after readiness checks. Ending without successor requires an agreed gap/closure policy. |
| `completeRental` | `uid, completedOn`; recheck closure blockers and close rental-bound performer intervals atomically. Physical release is separate; no independent item completion in v1. |
| `cancelRental` | `uid, reason`; proposed v1 restriction: before valid work/financial documents. Post-work termination needs policy. Preserve physical holds until return. |
| `releaseRentalEquipment` | `assignmentUid, releasedAt`; require an ended interval and valid chronology. Does not clear repair blocks or other commitments. |

## Rules and conversion

Create snapshots use the price effective at agreement creation, not a future start. If a price exists, its reviewed UID/currency must match; otherwise ask for review. A missing price remains null, never zero. Original intervals start at rental-start midnight in the business timezone; future assignments are not current physical holds before that boundary.

A substitute differs from both original and failed equipment and belongs to the incident's item. Returning to the original is an explicit action. Assignment history is immutable once work references its physical equipment. All changes affecting billing inputs update the rental's billing-specific revision inside the transaction; no client revision input is required.

Map old number/completion-date/payment-mode names. Preserve snapshot prices and proven original assignments. Do not infer original equipment from the current substitute or require an operator at rental creation. Retain legacy per-item dates/statuses and OperatorAssignment as historical data until reconciled, then retire incompatible writes.

Rework the unique unreleased-hold constraint: returning to a machine already held by this item must not require false release. Prevent cross-item holds under equipment locks. Completion cannot silently discard unfinished work or entries after completedOn and never repairs machines. Review A→B→C→A, missing prices and competing allocations.
