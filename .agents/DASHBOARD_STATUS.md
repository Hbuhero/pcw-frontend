# Dashboard implementation status

Date: 2026-10-15. Scope: `.codex/new-implementation-phases/02-dashboard.md` local phases, independent of the roadmap's global phase numbers.

| Local phase | Implemented | Remaining contract or verification |
| --- | --- | --- |
| D1 — Readable composition | Responsive dashboard with four planned metric positions when financial capability exists, active rentals, missing-log attention, breakdown follow-up, work-log state, fleet availability and account activity. Each live panel has loading, empty and error states. Development route has explicitly fictional fixtures. | Rendered keyboard/contrast check with a real authenticated account. |
| D2 — Accurate read models | Active rentals use `activeRentalsPageable`; breakdowns use unresolved `breakdownsPageable`; physical fleet uses `equipmentAvailabilityPageable` with distinct equipment IDs. Own activity uses `getMyActivityPageable`. Results are held in the generic `store-item` cache. Counts are withheld when a complete fleet read cannot be made. | Backend has no date-scoped dashboard/work-log summary, missing-log register, invoice register/receivable query, or institution scoping on these current selectors. The UI marks those values unavailable or omits the invoice card without its capability. |
| D3 — Operational shortcuts | Rental, breakdown, Work Log and equipment links work; rentals accept the Active URL filter. Dashboard refreshes live reads on entry and manual refresh. | A saved work log cannot remove a missing-log alert until the backend exposes that alert and Work Log supports its date/tab route. |
| D4 — Integrated verification | Build and existing unit suite pass; development fixtures reviewed at desktop and phone widths. | Interrupted workday/substitute reconciliation requires the new server read model and workflow data. |

The Customer, Equipment and Operator registers, details and forms already use `ReferenceStoreService` and `StoreItemEntity`. Their existing backend operations cover the current identity CRUD. Proposed linked work, payment, maintenance and institution-scope features are still dependent on backend contracts; they were not represented as live dashboard data.
