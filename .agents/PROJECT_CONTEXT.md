# Project Context

## Context Metadata

Last analyzed commit: `8499cc24e218a6ab3927e507b3c7363c7d85393f`
Last updated: 2026-10-24
Analysis mode: incremental (current uncommitted worktree; focused comparison of routed PCW workflows with sibling backend source)

Review limitation: source inspection only; no tests, builds, type checks, or live API calls were run. UI and backend behavior described below is implementation evidence, not runtime certification.

## 1. Project Overview

Portico Construction Works (PCW) is an Angular frontend for equipment registers, rentals, work logs, breakdowns, maintenance, dashboard summaries, and business reference settings. The current routed application lives under `src/app/pcw/`; the repository also retains a broad earlier shared component, service, and NgRx layer. PCW pages use GraphQL through feature adapters and both the standalone kit and shared Material controls. The server is in the sibling `../backend` Django/Graphene repository, inspected for the feature comparison; there is no server implementation inside this frontend repository.

## 2. Repository Structure

```text
src/app/pcw/                 Current routes, pages, forms, shell, access and API adapter
src/app/shared/ui/           Standalone design-system controls used by PCW
src/app/shared/components/   Earlier NgModule-exported controls and widgets
src/app/shared/with-reusable-table/  Separate client-side table
src/app/services/            Cross-cutting and older feature services
src/app/store/               NgRx state and GraphQL documents for older domains
src/app/guards/              Session and route guards, HTTP interceptor
src/environments/            Development, test/demo and production endpoint settings
src/styles/                  Theme and global styles
```

## 3. Technology Stack

Angular 20, TypeScript 5.8, RxJS 7.8, Angular Material/CDK, Apollo Angular and GraphQL, NgRx Store/Effects, ngx-translate, ngx-permissions, Tailwind 3, ApexCharts/Chart.js, ExcelJS, PDF/Word export libraries. `package.json` defines Angular CLI build/serve and Karma/Jasmine tests. The frontend stores session data in browser storage via `secure-ls`.

## 4. Application Architecture

`AppModule` bootstraps `AppComponent`, `SharedModule`, NgRx, Apollo, translation, HTTP interceptor, and a user-role initializer. `AppRoutingModule` routes login and the lazy PCW pages through `PcwShellComponent`. `PcwAccessService` loads the signed-in user's authorities, and route permission checks gate the operational pages. PCW pages call `PcwApiService`, which builds backend GraphQL operations and converts response envelopes to typed promises. Earlier services and NgRx effects remain available but are not the primary PCW page data path.

### Reusable UI: current standalone kit

The public barrel `src/app/shared/ui/index.ts` exports the following. Its `EA_UI` array is also re-exported by `SharedModule`. Components added after that array (`pcw-*` presentation/layout/tabs/accordion/validation) are barrel exports for direct standalone imports, **not** entries in `EA_UI` or `SharedModule`.

| Family | Available components and features | Source |
|---|---|---|
| Core | `ea-icon` resolves local names, Lucide icons and aliases; `ea-kicker`, `ea-glass-card`, `ea-avatar`, `ea-status-chip`, `ea-progress-bar`, `ea-sparkline` supply display primitives. | `shared/ui/core/` |
| Actions | `ea-button` has variants, sizes and loading/disabled states; `ea-icon-button`, `ea-back-button`, `ea-system-button`, `ea-save-area`, `ea-segmented` cover icon actions, navigation, form footer and segmented choice. | `shared/ui/actions/actions.components.ts` |
| Form controls | `ea-input`, `ea-textarea`, `ea-select`, `ea-checkbox`, `ea-radio-group`, `ea-chip-group`, `ea-search-field` implement Angular `ControlValueAccessor`. Input/textarea expose hints, errors and disabled/readonly states; select offers option notes, local search, loading and `searchChange` for remote lookup. | `shared/ui/forms/forms.components.ts` |
| Feedback | `ea-attention-banner`, `ea-empty-data`, `ea-no-data`, `ea-loader`, `ea-spinner` provide callouts, empty states and busy indicators. | `shared/ui/feedback/` |
| Data display | `ea-kpi-tile`, `ea-counter-card`, `ea-gauge`, `ea-split-donut`, `ea-arrival-curve`; `ea-league-table`, `ea-config-list`, `ea-permission-matrix`, `ea-feed-list`. These are display/interaction components with caller-supplied data, distinct from the older query-capable charts. | `shared/ui/data/` |
| General table | `ea-data-table` renders supplied rows with text/chip/bar/action/template cells, caller-controlled sort, one-based pagination, selection, row actions, mobile cards, skeleton/error/empty states and retry output. It does **not** fetch or export data. | `shared/ui/data/lists.components.ts` |
| Overlays | `ea-modal-header`, `ea-drawer-row`, `ea-drawer`, `ea-dialog`, `ea-confirmation-dialog`, `ea-confirm-host`. `ConfirmService.ask()` provides a promise-based confirmation queue; the host is mounted in `AppModule`. Drawer includes focus trap, scrim/Escape close and projected content/footer. | `shared/ui/overlays/overlays.components.ts` |
| Navigation | `ea-sidebar`, `ea-top-bar`, `ea-scope-crumbs`, `ea-role-switcher`, `ea-theme-toggle`, `ea-page-header`. Shell uses sidebar/top bar; some kit navigation components are not used by routed PCW pages. | `shared/ui/navigation/navigation.components.ts` |
| Newer PCW-only exports | `pcw-money` preserves decimal string precision, `pcw-duration`, `pcw-workspace-layout`, `pcw-tabs`, `pcw-work-item-accordion`, `pcw-validation-summary` and form-focus helpers. Preview demonstrates tabs/accordion; pages import validation and presentation utilities directly where needed. | `shared/ui/core/presentation.components.ts`, `core/workspace-layout.component.ts`, `navigation/tabs.component.ts`, `data/work-item-accordion.component.ts`, `forms/validation-summary.component.ts` |

### Reusable UI: earlier `SharedModule` layer

These remain declared/exported in `src/app/shared/shared.module.ts`; being exported does not establish active PCW page use.

| Family | Capabilities | Source |
|---|---|---|
| Schema-driven forms | `main-dynamic-form` renders `FieldConfig[]`, sorts fields, sets visibility/validators from `showWhen`, handles submit/cancel/attachment events. Wired field types include input, textarea, checkbox, radio, date/date range, time, phone, select/group select, paginated select, text editor, map, chips and attachment; a number component exists but is commented out of the dynamic field mapper. `DynamicFormService` creates untyped controls, binds validations and evaluates visibility expressions. | `shared/components/dynamic-forms-components/` |
| Material table | `app-paginated-data-table` owns GraphQL/NgRx loading, server or in-memory filtering/search, sort, selection, configurable columns/actions, card/table mode and Excel/PDF/Word export. `ea-table-toolbar`, `ea-row-actions` and `app-paginated-data-table-configs` support it. | `shared/components/paginated-table/` |
| Hybrid table | `app-data-table-hybrid` subscribes to a table-data observable and supports optional pagination, checkbox/action columns, search, sorting, column filtering and XLSX/PDF report download. | `shared/components/data-table-hybrid/` |
| Simple table | `app-with-reusable-table` accepts an array and performs in-memory status-tab filtering and recursive text search; exposes menu action events. A page-size choice exists, but the inspected class does not slice the returned rows. | `shared/with-reusable-table/` |
| Charts | ApexCharts-based reusable bar/line/area, pie, donut and horizontal bar components. The donut can source data from store actions/selectors, a query function or a GraphQL document and emits export requests. | `shared/components/dashboards/` |
| Documents and media | PDF viewer/wrapper, popup PDF, Excel viewer, image cropper modal, drag/drop attachments, profile-photo control, map, stepper, password strength bar and report filter. Note: `ProfilePhotoUploadComponent` exists in source but is absent from `SharedModule` declarations/exports. | `shared/components/` |
| Accessibility | In-app accessibility panel with individual text, contrast, image, motion, mask and screen-reader controls; separate `app-accesibility-widget` dynamically loads an external local script. | `shared/components/accessibility-components/`, `shared/components/accesibility-widget/` |
| Template utilities | Dozens of pipes for formatting, filtering, dates, safe content and permissions; directives for outside click, animations, drag/drop and import/export. Only the subsets listed in `SharedModule` are globally exported. | `shared/pipes/`, `shared/directives/` |

### Reusable services

| Service | Implemented features and interface | Source |
|---|---|---|
| `PcwApiService` | Feature-specific, promise-based paged/single/related GraphQL queries and mutations (`page`, `pageBare`, `one`, `queryFor`, `listFor`, `command*`). Normalizes status/error envelopes into `PcwApiError`. Fields/query names are supplied by pages. | `pcw/data/pcw-api.service.ts` |
| `PcwAccessService` | Loads `meQuery`, caches by current token, exposes authority/role/name/loading/error signals and `can()`. Development routes bypass permission checks. | `pcw/data/pcw-access.service.ts` |
| `AuthService` | OAuth password/OTP login, token persistence and timed refresh, logout, password/reset operations and user observables. | `services/auth.service.ts` |
| `StorageService` | `secure-ls` get/set/remove/clear wrapper used for tokens/profile. The `expired` parameter of `set` is unused. | `services/storage.service.ts` |
| `GraphqlService` | Older generic Apollo promise/observable query, mutation and subscription wrappers; response interpretation remains with callers. | `services/graphql.service.ts` |
| `UserManagementService` | Earlier profile/role fetch, ngx-permissions loading, notification summary and mark-read mutation; used during app initialization. | `services/user-management.service.ts` |
| `InactivityTimerService` | Starts inactivity warning dialog and logout timer using configured session timeout. | `services/inactivity-timer.service.ts` |
| `NotificationService` | Material snackbars, response-code messages, redirects, legacy-shaped confirmation result via `ConfirmService`, date formatting. | `services/notification.service.ts` |
| `DialogService` / `DynamicModalServiceService` | First opens arbitrary Material dialogs and wraps `ConfirmService`; second maps confirmation themes/icons to the same confirm service. | `services/dialog.service.ts`, `services/modal-service.ts` |
| `ExportService` / `FilesService` / `ExportHelperService` | Full table export to Excel/PDF/Word; simpler Excel import/export and base64/PDF download; confirmation prompt for PDF/Excel/CSV respectively. `ExportHelperService` does not generate a file. | `services/export.service.ts`, `services/files.service.ts`, `services/export-helper.service.ts` |
| `AttachmentService` / `MediasUploadService` | First uploads one file, reads attachment metadata with GraphQL, controls loading state and opens a PDF; second uploads one/many files, optionally uses cloud/stream backend, and compresses raster images to WebP when smaller. | `services/attachment.service.ts`, `services/medias-upload.service.ts` |
| `DataService` / `FieldsService` / `SettingsService` | General date/string/array/object helpers; field metadata/value formatting; dialog management plus date/time/object/array helpers. | `services/data.service.ts`, `services/fields.service.ts`, `services/settings.service.ts` |
| `DashboardService`, `TermsService` | Older GraphQL dashboard result extraction and module terms lookup. | `services/dashboard.service.ts`, `services/terms.service.ts` |
| `CustomTranslateLoader`, `InitTranslationService`, `HelperService` | GraphQL translation loader registered in `AppModule`; separate store-loading initializer currently not called at bootstrap; translation/helper functions. | `services/custom-translate-loader.ts`, `services/init-translation.service.ts`, `services/helper.service.ts` |
| `FingerprintService`, `DarkModeService`, `LoggingService`, `PaginationService`, `ResponseCodeService` | Visitor ID cache; theme setter currently fixed to light; logging; mutable current-page value; response-code descriptions. | `services/` |

## 5. Core Domain Model

`pcw/interfaces/` models rentals and items, equipment assignments, workdays/shifts, breakdowns/repairs, billing, and register records. Backend GraphQL responses use `Response<T>`/`PageResponse<T>` envelopes and page metadata. There is no frontend database schema. Older NgRx entity models under `store/entities/` represent users, administrative areas, translations, notifications and shared attachments.

## 6. Main Application Flows

Login form → `AuthService.login()` → OAuth access-token HTTP endpoint → `StorageService` → shell. Shell/guards load roles or authorities; PCW pages call `PcwApiService` → Apollo HTTP GraphQL → page signals and `ea-*` UI. Mutating pages use `PcwApiService.command*` and refresh their lists/details. Access failures surface through service error signals or `PcwApiError`. Development preview has fictional fixtures and a separate guard.

## 7. APIs and Interfaces

Frontend routes include `/login`, `/dashboard`, `/rentals`, `/work-logs`, `/work-logs/table`, `/breakdowns`, `/maintenance`, `/equipment`, `/customers`, `/operators`, `/system-settings/currencies`, `/system-settings/work-categories`, and `/cash-accounts`, plus detail routes for rentals, breakdowns, maintenance, equipment, customers, and operators. `/invoices` is a placeholder. `/overview`, `/work-log`, `/currencies`, and `/work-categories` redirect to current destinations. `/development/components` and development-prefixed routes also exist. GraphQL selections live in feature definitions and `store/entities/**/*.graphql.ts`; `PcwApiService` executes them.

The sibling backend builds its root schema from `config/modules.py:ALL_MODULES`, subject to installed apps. All nine registered business modules have a corresponding frontend area. Billing and payments are installed in backend settings but omitted from this API module registry; their source files alone do not establish available root operations.

## 8. Persistence and Data Layer

Server data is fetched over GraphQL. NgRx reducers/effects remain registered for selected older entities and loading state. Browser session/profile storage is through `StorageService`; no active IndexedDB repository was found in the inspected application path despite an environment version setting and dependency.

## 9. Authentication and Authorization

`AuthService` obtains access/refresh tokens and schedules renewal; `graphql.module.ts` attaches bearer authorization for HTTP and websocket operations. `AfterLoginGuard`, `BeforeLoginGuard` and `permissionGuard` protect routes. `PcwAccessService` uses backend authorities for current PCW navigation/actions; `UserManagementService` separately loads ngx-permissions from an older profile query. Development routes deliberately allow local preview permissions.

## 10. External Integrations

OAuth/HTTP and GraphQL/GraphQL websocket endpoints are configured through environment files. Optional media upload and map/weather/Google fields exist; empty configuration values do not establish a working integration. Accessibility widget loads `/assets/js/ega-accessibility.js` at runtime. Chart and document export libraries run client-side.

## 11. Configuration

`environment.ts` is local development (localhost backend); `environment.demo.ts` replaces it for the `test` build and `environment.prod.ts` for production. The latter two currently contain example attendance-domain endpoints, so deployment values need review. Key families: auth/server/media URLs, websocket URL, OAuth client ID, session timeout, logging/permission flags, optional map/weather/Google settings. Do not copy secret values into documentation. `angular.json` controls replacements and output paths.

## 12. Error Handling and Validation

`PcwApiService` throws `PcwApiError` for absent/failed envelopes or transport/GraphQL errors. Pages render local errors/retry controls. Standalone form controls accept caller-supplied error/hint strings and implement Angular forms; PCW forms add domain validation. Older dynamic forms use `FieldConfig` validators and conditional rules. `NotificationService` centralizes snackbar messages; some older helpers return null or empty data after reporting an error.

## 13. Background and Scheduled Processing

No backend jobs in this repository. Browser timers schedule token refresh and inactivity warnings/logout; Apollo has websocket subscription support.

## 14. Testing

Karma/Jasmine test script is `npm test`. Observed tests include UI foundation behavior, PCW API adapter, role handling and PCW forms. This analysis did not run the suite; no coverage claim is made.

## 15. Build, Run, and Development Workflow

`npm start` serves on port 4255; `npm run build` builds the `test` configuration; `npm run build-prod` builds production; `npm test` runs Angular tests. `npm run watch` builds with the development configuration. `package-lock.json` and `bun.lock` both exist, so choose the package manager deliberately.

## 16. Current Implementation Status

### Implemented

Current PCW routes, login/session infrastructure, permission-gated registers, rental creation/extension/cancellation/physical return, work entries and corrections, breakdown repair/readiness/replacement flows, maintenance scheduling/lifecycle/history, dashboard reads, GraphQL adapters, standalone controls and SharedModule exports.

Business settings provide currency create/update/deactivation and work-category create/update/archive. Equipment forms hold a typed `Currency` in `EquipmentDraft`, select records using `CurrencyCatalogueService`, and serialize their code in `EQUIPMENT_API`; the backend equipment field and GraphQL input still use strings. This UI change is not a backend foreign-key migration.

### Partial / In Progress

The current worktree has extensive uncommitted PCW migration changes. New `pcw-*` components are barrel exports but not included in `EA_UI`; direct imports are required. Translation initialization is commented out in `AppModule`. Some optional external integrations have blank configuration.

### Frontend/backend feature gaps observed on 2026-10-24

| Area | Current comparison |
|---|---|
| Rentals | Create, read, extend, cancel, replacement and physical-return flows exist. The UI disables agreement editing, although `rentals.services.update_rental` supports metadata, permitted agreement changes and existing-item price updates through `createUpdateRental`. Completion is also blocked by the backend service, so it is not a frontend-only gap. |
| Equipment | The routed page uses `ReferenceWorkspaceComponent`/`ReferenceDetailComponent`. Manual downtime create/update/end and detailed availability/history are not exposed there; some downtime controls remain in the unrouted equipment branch of `RegisterPage`. Backend permits a missing catalogue price or clearing both price and currency, while the form requires both. |
| Reference lifecycle | Customers/equipment/operators have create/edit/list/detail and a deactivation action. No routed reactivation or distinct soft-delete action was found despite backend active updates and delete mutations. Related-history content in `reference-detail.component.html` is a placeholder. |
| Work logs | Normal/breakdown/resume recording, entry correction, plan correction, voiding, complete/reopen plan, missing logs and export are wired. This area has substantial coverage; no exact feature-completeness percentage was calculated. |
| Breakdown/maintenance | Most primary lifecycle actions are wired. Repair completion is supported via `recordRepairUpdate(resultingStatus: REPAIRED)` even without using the dedicated `markRepairCompleted` alias. Maintenance supports schedule/revise/start/complete/cancel and history. |
| Runtime settings | The page titled System settings covers `business_settings` currencies/categories only. Backend `configuration` operations `getSystemSettings`, `updateSystemSetting`, and `resetSystemSetting` have no current PCW management screen. |
| Administration | Backend user/role/permission administration, full audit/error management, notification configuration/preferences, attachment management and optional workflow administration have no corresponding current PCW routes. Existing utilities or old components are not evidence of a reachable workflow. Dashboard activity is a limited audit consumer. |
| Finance | Invoice UI is a placeholder. Billing/payments modules are absent from the root API registry; billing source also references older `WorkShift`/`ShiftTypeChoices` contracts. Financial completion is unfinished across both layers. Cash-account route exists without a sidebar entry and has argument mismatches against its dormant backend API. |

Recommended sequence: fix register lifecycle payloads and optional-price handling; expose equipment downtime and useful filters/history; add rental agreement editing; implement user/role and runtime configuration screens; reconcile financial backend contracts before connecting invoices/completion.

### Planned / Referenced but Not Implemented

`CONFIGURATION_TOKEN` carries a placeholder description for future translation use. An IndexedDB version setting exists without a demonstrated PCW persistence flow.

### Deprecated / Legacy / Unused

Earlier table/form/chart systems remain exported and some are actively reused: `ReferenceWorkspaceComponent` uses the shared paginated Material table. Current routing uses nested feature components, while older flat `pages/work-log.page.ts` and `pages/breakdowns.page.ts` contain stale operations and are not the current route targets. `ProfilePhotoUploadComponent` exists but is not in `SharedModule`. The `ea-*` prefix remains on much of the standalone kit.

## 17. Important Technical Decisions

PCW route pages are standalone and lazy-loaded. `ea-data-table` is controlled by its host: sort, page, row selection and data loading remain page responsibilities. `PcwApiService` sets `network-only` fetch policy and checks both GraphQL errors and response status. Monetary display functions keep decimal strings to avoid floating-point rounding.

## 18. Known Risks and Technical Debt

### Contract findings from the feature comparison

- `ReferenceStoreService.archive` sends all `spec.toInput(existing)` values with `active:false`. For equipment this includes `dailyRate` and `currency`; backend `_apply_catalogue_rate` rejects supplied price fields when the requested active state is false. This is a source-level incompatibility, not a tested runtime result.
- The same adapter resubmits every form field on edits, rather than preserving backend omitted-field semantics. This limits safe edits to inactive records and optional prices.
- `RegisterPage` sends the default `filters` argument for cash-account paging, but the payments query accepts `filtering`. Updates put `uid` inside `CashAccountInput`, while the backend requires a separate mutation argument. The payments module must also be registered before these APIs are reachable.
- Reference registers disable advanced filter/export controls and do not expose equipment `currencyCode`, `missingRate`, or availability-status filters. Some dropdown loaders fetch only the first 100 matches.
- Current equipment storage is still a backend string code. A full Currency relationship conversion remains separate work; `EquipmentDraft.currency` is the frontend form model.

### Duplicate and overlapping components: plain-language comparison

The suggested replacements below are **proposals**, not implemented components. “One component” means one public component for that job, with optional features enabled through inputs and small data adapters. This lets a simple screen use a simple configuration while retaining the specialist features elsewhere.

#### Tables: four ways to show records

| Component | Features it has now | Where it is used / limitation |
|---|---|---|
| `ea-data-table` | Shows rows passed in by a page. Supports sorting and page-change events, row clicks and actions, checkboxes, custom cells, mobile cards, loading placeholders, empty/error messages and Retry. | Current PCW pages use it. The page must fetch, search, filter and export the records. |
| `app-paginated-data-table` | Fetches through GraphQL or accepts externally paged data; supports search, filters, configurable columns/actions, table/card views and export. | Used by current reference registers through `ReferenceWorkspaceComponent`; those pages supply external data and disable some optional features. |
| `app-data-table-hybrid` | Subscribes to supplied data; supports Material sorting, previous/next page controls, checkboxes, a custom action template, column filtering and XLSX/PDF report download. | Exported by `SharedModule`; current PCW pages do not use it. Report controls depend partly on the current route. |
| `app-with-reusable-table` | Shows an array with status tabs, text search across nested values, profile/status/action cells and a row-action menu. | Exported by `SharedModule`; current PCW pages do not use it. Its “rows per page” choice changes a variable but does not actually limit the displayed rows. |

**Suggested consolidation, after design review:** use `app-paginated-data-table` as the feature-rich visual prototype for the new registers; retain `ea-data-table` in current PCW pages while live integration is deferred. Then choose one public table based on both the approved visual prototype and the needed data contract. Preserve the older table's search/filter, density, column, selection, action, card and export features; preserve `ea-data-table`'s controlled loading/error/retry and responsive behavior. A future shared data-source contract could be `load({page, size, sort, search, filters})`, with local and PCW adapters and shared `ExportService`. Do not remove either implementation before consumer/feature checks; fix the reusable table's misleading page-size UI if it remains exposed.

#### Forms and selects: two ways to build a form

| Component | Features it has now | Difference to keep in a combined version |
|---|---|---|
| `ea-input`, `ea-select`, `ea-textarea` and other `ea-*` controls | Current PCW form controls. Work with Angular forms; offer labels, hints, error text and disabled states. `ea-select` accepts caller-provided options, local search, a loading indicator and a `searchChange` event for a page to fetch new choices. | Pages arrange controls and own validation. `ea-select` does not itself page through GraphQL results. |
| `main-dynamic-form` and `DynamicFormService` | Build a whole form from `FieldConfig[]`; create controls and validators, change field visibility based on another value, sort fields and emit submit/cancel/attachment events. | Useful when a screen needs forms defined by data instead of handwritten templates. |
| `app-select` | Material select tied to the older field configuration. Implements Angular form control support, searches configured fields, and reveals long local option lists in batches while scrolling. | Its option format and field configuration differ from `ea-select`. |
| `app-paginated-select` | Material select tied to the older field configuration. Implements Angular form control support and searches/loads further choices through GraphQL; can open a selection table. | It owns remote loading, which `ea-select` currently leaves to the page. |

**Suggested consolidation, after design review:** prototype the wide, sectioned phase dialogs with `main-dynamic-form` and its existing Material fields, while retaining handwritten PCW forms. Its conditional visibility, validators and specialist fields are useful; do not discard them for visual reasons. Decide whether one renderer should wrap the shared `ea-*` field visuals only after checking field parity, focus/error behavior and page-specific composition. A unified select should eventually cover static and remote options, single/multiple selection, loading, scrolling and a full-list dialog. Migrate one field type at a time; do not remove the older form path until attachment, date/time, phone, rich-text and map fields have equivalents.

#### Charts: three overlapping circular charts

| Component | Features it has now | Difference |
|---|---|---|
| `ea-split-donut` | Small fixed-size SVG donut with total in the center and clickable colored legend/segments. Receives ready-to-display segments. | Simple presentation component; current kit styling. |
| `app-reusable-pie-chart` | ApexCharts component given series and labels. Can show pie, donut, radial bar, polar area and semi-circle variants; configures legend, colors and size. | More chart types and appearance controls, but does not own the data query. |
| `app-reusable-donut-chart` | ApexCharts donut that accepts static items or obtains data from NgRx, a function or GraphQL. Has loading/error state and emits PNG/SVG export requests. | More data-source and export features, but only for donut charts. |

**Suggested single chart:** expose one `pcw-circular-chart` with `type` (`pie`, `donut`, `radial`, `polar`), series/segments, labels, total, colors, legend, size, click and export options. Keep its input data ready for display; use a data adapter outside the chart for NgRx/GraphQL loading. This preserves the simpler PCW presentation while allowing the older variants and exports. Compare the rendered variants and interactions before removing either ApexCharts component.

#### Document viewing: wrapper, viewer and popup

| Component | Features it has now | Difference |
|---|---|---|
| `app-pdf-viewer-core` | Renders a PDF from URL or base64 using the PDF library; controls height, zoom, toolbar buttons, text layer, iframe mode and fullscreen. | It contains the viewing behavior. |
| `app-pdf-viewer` | Passes the same PDF inputs through to `app-pdf-viewer-core`. | It is a thin wrapper with no separate viewing feature in its class. |
| `app-view-pdf-in-popup` | Renders inside a Material dialog and chooses a PDF, image, video, audio, CSV or Excel preview by file type. Uses `app-pdf-viewer` for PDFs. | It adds dialog and non-PDF preview behavior. |

**Suggested single preview component:** expose `pcw-file-preview` with `source`, `fileType` and `title`. Keep the PDF viewer's toolbar/zoom/fullscreen settings and the popup's media/Excel handling. Render the same component inline or open it in a dialog through a small service. Remove the pass-through PDF wrapper once all callers use the public preview component.

#### Accessibility: two different entry points

| Component | Features it has now | Difference |
|---|---|---|
| `app-accessibility` | In-app panel for screen reading, contrast, saturation, text size/spacing/alignment/line height, screen mask, animation pause, link highlighting, hiding images and dyslexia-friendly display. | All these controls have source in this repository. |
| `app-accesibility-widget` | Creates a host element and loads `/assets/js/ega-accessibility.js` to initialize a separate widget. | The script is absent from the repository's `src/assets`, so its actual tools and runtime availability cannot be confirmed from this code. |

**Suggested single entry point:** use the in-app panel as the public accessibility component. Inspect the widget script or a running deployment to identify any extra tools, then add those before removing the widget entry point. The repository alone does not establish feature parity.

### Related service overlaps and other findings

| Area | Current difference and suggested direction |
|---|---|
| Confirmation | `ConfirmService` renders the dialog. `DialogService.confirmation`, `DynamicModalServiceService.open`, and `NotificationService.confirmation` wrap it with different options/result shapes. Keep one core confirmation API and migrate callers from the wrappers, preserving any legacy result contract during transition. |
| Upload and export | `AttachmentService` uploads one file, reads metadata and opens PDFs; `MediasUploadService` supports single/multiple uploads and image compression. `ExportService` generates Excel/PDF/Word, `FilesService` imports/exports Excel and downloads PDF, while `ExportHelperService` only asks for confirmation. Combine these behind one file API with separate upload, download, preview and export methods; retain their different response needs. |
| General helpers | `DataService` and `SettingsService` both sort and deduplicate arrays; `SettingsService` and `NotificationService` both format dates. Formatting pipes also overlap in purpose. Move pure operations into one tested utility per concern and let services focus on dialogs, notifications and I/O. |
| Permission data | `PcwAccessService` reads current PCW authorities; `UserManagementService` loads an older profile into ngx-permissions during bootstrap. Choose one source of truth for PCW access and adapt the older permission consumers to it. |
| Registration/configuration | `SelectSearchComponent` occurs **twice in one `DynamicFormsImportExport` array**: this is a duplicate registration, not two components with different features. Remove the repeated entry when that array is edited. `ProfilePhotoUploadComponent` is absent from `SharedModule`; production/demo endpoint values are example-domain values. |
| Theme/storage | `DarkModeService` currently forces light even when toggled; `StorageService.set(..., expired)` does not implement expiration. |

## 19. Agent Handoff Notes

Begin with `pcw.routes.ts`, a representative PCW page, `PcwApiService`, and `shared/ui/index.ts`. Treat `SharedModule` as compatibility infrastructure. Check whether a component is in `EA_UI`, only barrel-exported, or only present as a source file before promising it is available to a template. Preserve the dirty worktree; do not overwrite ongoing migration changes. Verify backend GraphQL field names against the deployed schema before altering adapter-generated operations.

### Design-only fit to `.codex/new-implementation-phases/` (proposed work, not current behavior)

Scope of this study: UI/UX composition and fixture-driven interactions only. Do not change GraphQL, NgRx, financial rules or domain command contracts during this stage. The phase package dated 2026-10-14 sets Figtree, a dark `#080804` sidebar, `#F3F3F2` workspace, white surfaces, `#E4F468` accent, compact tables, 8px controls, 16px cards and accessible mobile forms. The current kit is Inter/teal with a white sidebar. Rentals and Work Log layouts and the replacement/resume dialogs have approved preview direction; rental detail, breakdown register/detail, maintenance, invoice and reference-data detail compositions are marked proposed. Dashboard has an editable base Figma layout but its navigation must follow the newer phase document. Treat unreviewed page compositions as design proposals, not approved screens.

**Main correction to earlier recommendation:** For design exploration, `app-paginated-data-table` plus `ea-table-toolbar` is a better *feature-rich visual starting point* than rebuilding every register from `ea-data-table`. It already renders Material rows, sticky headers, configurable cells/actions, search/filter/export controls, density and column settings, paginator and a selectable table/card view. `main-dynamic-form` and its Material controls similarly provide a useful form starting point. Their queries and optional NgRx hooks need not change for a fixture-based design study. Existing PCW pages currently render `ea-*`, so this is a design-base recommendation, not a claim that the older table is already integrated with PCW data.

| Legacy component/foundation | Existing UI/UX | Design-only changes to match the phase package |
|---|---|---|
| Theme and shell (not owned by older `shared/components`) | `src/styles/pcw/` provides tokens and compatibility aliases; `src/styles/theme.scss` overrides Material; `PcwShellComponent` and `ea-sidebar` render the present shell. | Set Figtree and the phase palette/spacing/radii once; update both semantic and legacy alias variables, Material theme overrides, shell/sidebar/top-bar styling and exact grouped navigation. Remove remaining glass/blur styling, use dark text on lime primary buttons, retain visible focus/reduced-motion support. Older shared components inherit this theme but cannot supply the app shell. |
| `app-paginated-data-table`, `ea-table-toolbar`, table settings and `ea-row-actions` | Most complete older register UI; toolbar is inside the table shell, card mode is user-selected, row click is mouse-only in the template, and empty copy mainly distinguishes search from initial emptiness. | Make toolbar slots/composition fit page-level header, metrics, alert, tabs/date navigation and filters without duplicate titles/actions; compact row rhythm, right-align/tabular numeric cells, text-plus-colour statuses, clear View versus overflow actions, total-results footer, responsive essential-column/card presentation, and distinct loading/empty/filtered-empty/error/read-only states. Prefer an explicit keyboard-accessible View action; do not rely on clickable rows alone. Use fixture states; defer live data integration. |
| `app-data-table-hybrid` and `app-with-reusable-table` | Hybrid has Material sorting/selection and basic pager; reusable table has status tabs, search and row menu, but its rows-per-page control does not limit visible rows. | Keep as design references for tabs/action patterns, not three parallel public register designs. Standardise on one visual register pattern first; do not use the reusable table's page-size UI as evidence of working pagination. |
| `main-dynamic-form`, `FieldConfig` fields, `app-radiobutton` | Responsive field grid, headings, required markers, inline errors, conditional fields, loading skeleton and many input types; radio UI is currently small pills. The `number` field type is declared but its dynamic mapper is commented out. | Compose fields into sectioned wide dialogs with a quiet summary column, fixed header/footer and scrolling body; use radio cards/segmented choices for rental period, payment method and work mode; add an explicit decimal-hours UI that distinguishes blank from zero and shows base/extension/total; provide focused error summary, dirty-dismiss warning, responsive full-screen mobile form and readable read-only context. These are front-end interaction/layout changes, not merely CSS. |
| `app-select`, `app-paginated-select`, chooser table, date/range/time controls | Searchable Material dropdowns, multiple select, loading, optional full-list chooser and date/time inputs already exist. | Restyle panels/touch targets and add visible no-results, unavailable-with-reason and loading states; design picker rows around stable identity plus context (customer contact, equipment code/status, breakdown reference, operator identity). Show selection chips/context and explain invalidated selections when date/rental changes. The data/eligibility source is deferred. |
| Legacy charts, PDF/file preview, upload, stepper and accessibility widgets | Specialized utilities are present but not central to the phase register/form layouts. | Preserve/recolour where used. Do not add decorative dashboard charts; prefer metric cards, attention strips and activity lists. File preview/upload and stepper are conditional page needs, not P1 blockers. |

**Page composition with the older pieces:** Dashboard (P1/P8) needs metric cards and two-column attention/activity layout around small register previews, not a chart redesign. Rentals (P3) adds metrics, attention strip, All/Active/Completed tabs, filters and a wide two-column Create Rental dialog around the legacy table/form. Rental detail adds an identity header and Equipment/Work Logs/Breakdowns/Billing tabs. Work Log (P4–P6) adds date-first navigation, Recorded/Missing tabs and a Normal/Breakdown/Resume form with visibly distinct expected versus actual fields and explanatory read-only context. Breakdowns adds separate repair/work/replacement badges and an Assign Replacement dialog. Customer, Equipments, Operators, Maintenance and Invoices reuse the same register/identity/detail/tab patterns, with invoice amounts right-aligned and tabular. These page shells, summaries, status combinations and dialog compositions are not already provided by the legacy table or dynamic form.

**Suggested design sequence (no backend dependency):** (1) theme/shell and a fixture gallery at desktop/tablet/phone widths; (2) one canonical register using the older paginated table, including all async/permission/empty variants; (3) one wide dynamic-form dialog with picker and radio-card/decimal-hour states; (4) compose Rentals and Work Log previews, then repeat the register/detail pattern for proposed pages; (5) keyboard, contrast, focus-return, dirty-dismiss and reduced-motion review. URL-preserved filter/tab/date state is a front-end UX enhancement that can be prototyped against fixtures. Backend contracts, live counts, availability, scoped search, mutation success and financial calculations remain deferred and must not be implied by the mock UI.

## 20. Key Files Reference

| File / Directory | Purpose |
|---|---|
| `src/app/pcw/pcw.routes.ts` | Current feature route and permission map |
| `src/app/pcw/data/pcw-api.service.ts` | PCW GraphQL adapter |
| `src/app/pcw/data/pcw-access.service.ts` | Authority and role signals |
| `src/app/shared/ui/index.ts` | Standalone kit exports and `EA_UI` array |
| `src/app/shared/ui/data/lists.components.ts` | Current controlled table and data lists |
| `src/app/shared/ui/forms/forms.components.ts` | Current reusable form controls |
| `src/app/shared/shared.module.ts` | Legacy declarations plus kit re-exports |
| `src/app/shared/components/dynamic-forms-components/` | Schema-driven form system |
| `src/app/shared/components/paginated-table/` | Legacy query-aware table |
| `src/app/services/` | Cross-cutting and earlier services |
| `src/app/graphql.module.ts` | Authenticated Apollo HTTP/websocket links |
| `src/environments/`, `angular.json` | Environment settings and build replacement rules |
