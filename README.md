# Portico Construction Works frontend

Angular 20 frontend for equipment-rental operations. Phases 0 and 1 implement backend-derived interfaces, reusable tables/forms, the light design system, responsive shell and existing sign-in. Feature routes remain honest placeholders for phases 2–6.

Follow the [style guide](.codex/Portico_Construction_Works_Frontend_Context_Style_Guide.md), [phased plan](.codex/phases/README.md) and [component reuse map](.codex/phases/component-reuse.md).

## Scope

Read `../backend` for interface definitions only. Do not add API services, transport adapters, GraphQL operations or network calls. Components accept supplied data/state and emit typed intents; previews never claim persistence. Existing authentication/Apollo/NgRx infrastructure is retained, not newly integrated.

Styles belong in the owning component/shared field module; exact semantic tokens live in `src/styles/pcw/`. Retained `ea-*` selectors and `EA_UI` exports support the reusable starter API; missing primitives use `pcw-*`.

## Development

Use Node 22.16+ or the available Node 24.19 runtime.

| Command | Purpose |
|---|---|
| `npm ci` | Install locked dependencies |
| `npm start` | Development server at `http://localhost:4255/` |
| `npm run build` | Optimized test-environment build in `dist-test/` |
| `npm run build-prod` | Production build in `dist-prod/` |
| `CHROME_BIN=/usr/bin/google-chrome npm test -- --watch=false --karma-config=karma.conf.cjs` | Headless Karma tests |

Open `/development/components` after `npm start` for labeled fictional table/form/overlay previews. The account popover switches between data-entry and super-admin presentations. Development routes are blocked in optimized builds. Business routes require the existing authentication guard; Users/Settings additionally require super admin.

The development server and development watch build poll for file changes every 1,000 ms to avoid native Watchpack watcher failures (`EINVAL`) in environments where filesystem notifications fail. This can use more CPU and adds up to roughly one second before changes are detected.

The optimized build no longer fetches Google Fonts. Remaining warnings concern retained CommonJS dependencies and vendor CSS inlining, not compilation failures.

## Implementation

- `src/app/pcw/interfaces/`: exact backend scalar/envelope/domain contracts; no invoice DTOs invented.
- `src/app/shared/components/`: NCC's components on Angular Material, styled with PCW tokens (light and dark): data table, paginated table, dynamic forms, modal header, save area, confirmation dialog, search field, searchable select, status chip, counter card, loader and empty states.
- `src/app/services/dialog.service.ts`: every dialog and side sheet is its own component, opened with data and closing with a result (`open`, `sheet`, `confirmation`, `choose`, `notify`).
- `src/app/shared/validators/` + `shared/material-module/form-imports.ts`: reactive forms with NCC's validators; `<mat-error>{{ control | fieldError }}</mat-error>` gives one wording app-wide.
- `src/app/pcw/forms/`: typed register and multi-item form compositions, without persistence.
- `src/app/pcw/development/`: isolated fictional fixtures and dirty-navigation-protected previews.
- `src/app/pcw/shell/`: grouped navigation, breadcrumbs, account popover, role visibility and responsive drawer.
- `src/app/pcw/pcw.routes.ts`: protected placeholders and lazy development preview.
- `src/styles/pcw/`: light-theme contract tokens and system-font fallback.

Tables emit one-based page and sort/selection/action events; hosts supply the rows and stable UID keys. `mobileCards` enables equipment-style phone summaries; default tables scroll only within their labeled region. Entity selects receive options and emit search intents, without fetching.

Backend permission differences and legacy auth-profile mapping remain integration concerns. No live login/backend persistence acceptance is claimed. The GitLab pull job requires `PCW_FRONTEND_DIR`.
