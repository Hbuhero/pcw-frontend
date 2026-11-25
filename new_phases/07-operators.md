# Phase 07 — operators

**Decision:** update `apps.operators`; keep operator contacts separate from login users. Depends on phase 01.

## Model

`Operator(BaseModel)`: `name: Text`, `phone: Text?`. Reuse inherited active/deactivated fields and methods; do not add a second active flag. Require a nonblank name.

<!-- TODO: Integrate institution ownership, reads and write authorization with your institution implementation. -->

## Queries

| Query | Purpose |
| --- | --- |
| `getOperator(uid)` / `getOperatorPageable(filters, pageable)` | Identity/contact/state; inactive records excluded from new current-work pickers. |
| `getOperatorWorkHistoryPageable(uid, dateRange, pageable)` | Phase-10 actual entries attributed to this operator. |
| `getOperatorUtilisation(uid, dateRange)` | Non-voided base plus extension minutes counted once. |

## Mutations

`saveOperator(uid?, name?, phone?)`: create requires name; update modifies supplied fields. Keep `deactivateOperator(uid)` and `reactivateOperator(uid)` as separate lifecycle commands using BaseModel methods. Require existing operator-management permissions; preserve past work.

## Rules and conversion

Select an operator on each work entry, including resumes. Historical rental operator assignments may remain default suggestions but cannot overwrite measured attribution. Rental creation does not require an operator.

Preserve inherited deactivation history and reconcile inconsistent flags. A currently inactive operator may remain on historical logs. Do not invent licence requirements, pay rates or payroll. Date-only logs cannot prove exact intraday conflicts; flag suspicious totals. Review different operators before/after breakdown and extensions counted once.
