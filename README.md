# eAttendance frontend

Angular frontend for eAttendance, the staff attendance platform for the public service of the
United Republic of Tanzania. The UI follows the eAttendance design kit (Claude Design project
"eAttendance dashboard rebuild"): deep navy glass surfaces, one cyan accent, Google Sans / Manrope,
dark theme by default with a light theme on `<html data-theme="light">`.

## Design system

- Tokens: `src/styles/eattendance/*.css` (copied verbatim from the kit). Every colour, radius, size,
  shadow and duration in the app reads one of these CSS variables.
- Components: `src/app/shared/ui/` holds one standalone `ea-*` component per kit component
  (`ea-button`, `ea-data-table`, `ea-drawer`, `ea-sidebar`, ...). Import `EA_UI` or single components.
- Icons: `ea-icon` draws the kit glyph set and falls back to `lucide-angular` for anything else.
  Material Icons and Font Awesome are not used.
- Angular Material is re-skinned to the tokens in `src/styles/theme.scss` and `_mod-mdc.scss`;
  native fields inside dynamic forms use the kit field classes in `_ea-fields.scss`.
- Tailwind (`tailwind.config.js`) only exposes token-based colours (`accent`, `green`, `amber`,
  `rose`, `violet`, `ink-1..4`, `glass`, `rule`, `track`) and kit radii.

## Screens

`src/app/eattendance/` contains the shell and auth screens only — there is **no page, record or
role data in the app**. The shell (sidebar, top bar with search and theme toggle, page header),
the `/login` screen and a placeholder landing page are all that ships; the placeholder tells you
the design kit is up and waiting for modules.

### Adding a module

Each feature module is one nav item plus its routes; the shell never sees module details:

1. Add routes as children of the routes in `src/app/eattendance/ea.routes.ts` (they live under `/`).
2. Register the sidebar entry through `EaNavigationService.registerModule(...)` with a
   `NavModule` from the kit (`key`, `icon`, `children[]`, and an optional `route`). The shell
   renders whatever is registered — nothing is hardcoded.
3. Build the module's screens from the shared UI kit (`src/app/shared/ui`) only — `ea-button`,
   `ea-input`, `ea-data-table`, `ea-drawer`, `ea-confirmation-dialog`, ... — and get data from
   the GraphQL/store layer (`src/app/store/`, `src/app/services/`). No UI code outside the kit
   may be hand-rolled; the legacy shared components exist only for existing flow compatibility.

## Requirements

- Node `v22.15.0` (Angular 20 requires Node `^20.19.0 || ^22.12.0 || >=24`)
- npm `>= v10.9.1`

> The machine default `node` is `v20.11.0`, which is too old. Use an nvm version, e.g.
> `export PATH="$HOME/.nvm/versions/node/v24.21.0/bin:$PATH"`, before `npm install`/`npm run build`.

## Development server

Run `npm run start` for a dev server on `http://localhost:4255/`. The app reloads
automatically when source files change.

## Build

- `npm run build` builds using the `test` configuration (output: `dist-test/`).
- `npm run build-prod` builds using the `production` configuration (output: `dist-prod/`).

## Project structure

```
src/
  app/
    common/       Shared interfaces and models
    guards/       Route guards and the auth HTTP interceptor
    eattendance/  Dashboard shell, landing placeholder, routes and auth screens
    services/     Core services (auth, graphql, storage, notifications, ...)
    shared/ui/    eAttendance UI kit (ea-* components, tones) — the only source of UI
    shared/       Kept infrastructure re-skinned to the kit (dynamic forms, data tables, viewers, ...)
    store/        NgRx store base, shared entities and system-configuration entities
  environments/   Environment configuration
  styles/         Kit tokens (eattendance/), Material theme, field and vendor styles
```

Add new module screens under `src/app/eattendance/pages/` or dedicated feature folders, register
them in `ea.routes.ts` and in `EaNavigationService`, and build them from `shared/ui` so they stay
on the kit.

## Code scaffolding

Run `ng generate component component-name`, or use
`ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).
