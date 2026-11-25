# P1 — shared UI implementation status

Date: 2026-10-14. Scope follows `.codex/new-implementation-phases/01-shared-design-and-shell.md`. This is a progress record, not a phase-complete sign-off.

| Local step | Implemented in this pass | Still required for acceptance |
|---|---|---|
| S1 — shell and tokens | Figtree theme tokens, solid light surfaces, dark/lime sidebar, exact nine destinations and legacy URL redirects. Maintenance and Invoices have honest, non-transactional placeholder pages. | Verify all parent-route active states and keyboard/mobile navigation in a browser. Figtree currently loads from Google Fonts; package it locally if offline support is required. |
| S2 — primitives and states | Decimal-hours validation, button/focus updates, responsive older table/card treatment, inline table loading/error/empty states and fixture gallery cases. Existing PCW page requests and payloads are unchanged. | Complete visual regression at desktop/tablet/mobile sizes and test long names and large TZS values. Do not treat the fixture gallery as live data. |
| S3 — pickers/summaries | Generic ID-valued entity picker with context-change and unavailable-choice invalidation, plus gallery examples. | Connect scoped Customer/Equipment/Operator/Breakdown/Replacement options to verified backend queries in later domain phases; add domain-specific summaries. |
| S4 — motion/focus/responsive | Dialog/drawer focus trap and restore, mobile full-screen dialog, fixed dialog footer projection, reduced-motion token support and mobile table cards. | Verify complete keyboard journeys, rendered contrast, dirty-form dismissal warnings and motion/responsive behavior in a browser. |
| S5 — command lifecycle | No live mutation path changed. | Confirm backend revision/idempotency/error contract before wiring shared save lifecycle. Preserve drafts on conflict/retryable failure and refetch aggregates only after server success. |

Verification so far: `npm test -- --watch=false` passed 44/44; `npm run build` and `npm run build-prod` passed. Angular still reports existing CommonJS and missing vendor stylesheet warnings. Unit tests emit an `NG0953` destroyed-output warning that needs diagnosis. No browser visual/accessibility sign-off was performed in this pass.
