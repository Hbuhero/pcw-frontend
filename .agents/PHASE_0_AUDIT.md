# P0 — implementation baseline and contract gates

Date: 2026-10-14. This records repository evidence, not a claim about the deployed backend. Source of target behavior: `.codex/new-implementation-phases/00-implementation-roadmap.md` and `01-shared-design-and-shell.md`.

## Current component map

| Concern | Implemented source | P1 decision |
|---|---|---|
| Shell/navigation | `src/app/pcw/shell/pcw-shell.component.ts`, `pcw-navigation.service.ts`, `src/app/shared/ui/navigation/navigation.components.ts` | Restyle and update the route/navigation hierarchy; preserve permission filtering and mobile drawer. |
| Theme/Material | `src/styles/pcw/*.css`, `src/styles/theme.scss`, `src/styles/_ea-fields.scss` | Move to phase tokens and Figtree; retain semantic aliases for older controls. |
| Tables | `src/app/shared/ui/data/lists.components.ts` is used by current PCW pages; `src/app/shared/components/paginated-table/` is the richer older table. | Keep current page data paths intact. Apply the shared visual language and demonstrate async states with fixtures. Consolidation is later work. |
| Forms/pickers | `src/app/shared/ui/forms/`, PCW handwritten forms, and older `shared/components/dynamic-forms-components/`. | Improve reusable controls, validation, accessible overlays and preview states without changing domain payloads. |
| Feedback/overlays | `src/app/shared/ui/feedback/`, `overlays/`, Material theme | Reuse and polish empty/error/loading, focus and dirty-dismiss behavior. |
| Gallery | `src/app/pcw/development/component-preview.page.ts` and fixture file | Extend the guarded, lazy development preview; no fixture data in production requests. |

## API/schema evidence and limitations

- No backend schema or resolver implementation is checked into this frontend repository. Existing PCW operations are assembled by `src/app/pcw/data/pcw-api.service.ts` and page files. Operation names and input types in the phase package are therefore not verified backend names.
- `PcwApiService.page()` sends `searchDto.pageableParam` plus domain `filtering` and reads `content`/`page` from a response envelope. Current routed pages use it rather than the older table's GraphQL helper.
- Current rental, work-day/shift and breakdown interfaces expose `version`; rental and billing models expose `billingRevision`. Several page commands send `expectedVersion` and/or `expectedBillingRevision`. This does **not** establish universal revision support for the new phase commands.
- A repository search found no PCW idempotency-key flow. Server idempotency, interval validation, institution hierarchy and new invoice/maintenance contracts remain unverified. Do not simulate successful writes in P1 fixture previews.

## Decisions/gates before later financial and command phases

- Confirm category-to-charge mapping, separate day/night rates, extension pooling/rounding and the operational target for Half day.
- Confirm whether night-only entry remains writable; the target form lists Half day, Full day and Day + night while historical data must remain readable.
- Confirm Day + night operator attribution, incomplete-work handling at rental completion, and permissions for corrections after invoicing.
- Confirm actual backend field names, availability/eligibility semantics, idempotency and expected-revision support before replacing PCW commands.

These gates do not block P1 tokens, navigation, fixture-driven component states or accessible front-end interactions. P1 must not present fixture totals, eligibility or invoice calculations as live/authoritative.
