# Phase 15 — dashboard

**Decision:** add a small read-only `apps.dashboard` API app. Reuse owning selectors and rules. Depends on phases 09–14 for relevant panels.

## Models

None. Counts, labels, missing logs, overdue tasks and balances are queries. Only add rebuildable projections later if measured performance requires them; any model added must inherit BaseModel.

<!-- TODO: Integrate institution scoping and panel authorization with your institution implementation. -->

## Queries

| Query | Purpose and rules |
| --- | --- |
| `getDashboardSummary(workDate)` | Active rentals, distinct machines with non-voided work, missing-log counts and permitted balances. Working and allocated are different metrics. |
| `getDashboardActiveRentalPageable(filters, pageable)` | Bounded active-rental preview with register-compatible definitions. |
| `getDashboardRecentWorkPageable(workDate, pageable)` | Actual machine/operator/date and original item/planned date; no grouped-plus-child double counting. |
| `getDashboardAttentionPageable(workDate, filters, pageable)` | Missing logs, incidents, replacements and overdue maintenance as distinct concerns. |

## Mutations

None. Action links invoke save/lifecycle mutations owned by the appropriate app. Dashboard does not create records or duplicate financial calculations.

## Rules and delivery

Apply capabilities per panel; omit inaccessible financial information. Unknown/policy-blocked values are not zero. Partial panel failure must not conceal available operations. Use bounded queries and relevant indexes before storing counters.

Machine counts use distinct physical equipment; contracted-item counts exclude substitutes. Expected work adds no utilisation. Review A=180 min/B=420 min against one plan: 600 actual minutes, one original billing item, independent repair/replacement/completion states. Each summary must match its linked register.
