# Porting the Angular starter into the PCW frontend

Status: plan, 2026-12-03. Nothing below is implemented yet unless marked **done**.

**Goal.** Bring everything the starter frontend (`ega_ridc/projects/software/angular-starter`) offers into
this repo, wired to the PCW backend, and leave the repo laid out as cleanly as the NCC frontend
(`ega_ridc/projects/software/ncc-cces/ncc-cces-v2-frontend`). Where the PCW backend has no API for a
starter feature, the feature is left out and listed in [Left out](#left-out-no-backend-support).

---

## 1. What the survey found

These facts shape every phase, so they come first.

1. **The starter's API calls don't match the PCW backend.** The starter was written for a different
   backend. Checking the root field of every starter GraphQL operation against
   `backend/docs/schema.graphql`, only about 16 of about 200 exist (`meQuery`, a few settings and user
   calls). The NCC frontend is no shortcut either: its backend is Java, and it matches only a handful
   more (`changeMyPassword`, `updateMyProfile`, `getPermissions`…).
   **So porting a feature means porting its screens and behaviour, then writing its GraphQL from scratch
   against the PCW schema.** Copying `*.graphql.ts` files across won't work.
2. **The backend can already check the frontend's GraphQL, but the check never runs.** `make validate-fe`
   (`backend/scripts/validate_fe_docs.py`) is meant to validate every `*.graphql.ts` document. Its
   pattern (`apps/core/frontend_documents.py`, `_CONST_RE`) matches `` const X = `…` `` but the frontend
   writes `` const X = gql`…` ``. It finds 0 documents and exits 1. With the pattern fixed, it finds 91
   documents and **163 failures**, all in starter-era files. Several of those are loaded by the running
   app:
   - `store/entities/uaa/auth-user.graphql.ts` and `user-management/system-user/user.graphql.ts` are
     imported by `AuthService` and `UserManagementService`. For example, `AuthService.changePassword`
     calls `changePasswordMutation`, which doesn't exist.
   - `system-configurations/languages` and `translation` run on **every app start**
     (`AppComponent.getLanguages`, `CustomTranslateLoader`) against operations that don't exist.
   - `work-log.graphql.ts` reports 6 parse errors, but those are false: it builds queries with a
     function (`${page(...)}`), which the static checker can't follow. The real operations are valid.
3. **The repo carries dead weight.** 77 of 418 source files can't be reached from `main.ts`
   (35 of them in `store/entities`). Much of what *is* reachable gets there only because `SharedModule`
   registers it. `new_phases/` (13 files), `datatable-extract/` (61 files) and `.agents/` (4 files) are
   committed but aren't part of the app.
4. **There are two data patterns.** About half of `src/app/pcw` uses the NgRx store-item
   (`store/entities/store-item`). The newer services in `pcw/data` call Apollo directly and keep state in
   signals, with their GraphQL inside the service file, where `validate-fe` can't see it.
5. **NCC's layout is the target.** NCC keeps the starter's skeleton but groups screens by business area:
   `modules/<area>/<screen>/`, one `<area>.routes.ts` per area, staff routes split into
   `app-routes.staff.ts`, sign-in pages under `guest/`, and each backend entity as just
   `store/entities/<area>/<entity>/{<entity>.graphql.ts, <entity>.model.ts}` on top of the generic
   store-item. It drops starter areas it doesn't use.
6. **PCW already has its own UI kit** (`shared/ui`: `ea-*` / `pcw-*` standalone components). The starter
   and NCC screens are built on Angular Material and Tailwind.
7. **The backend expects certain frontend paths.** It writes these into emails and notifications, so they
   must resolve: `/auth/set-password/:token` (`PASSWORD_RESET_PATH`), `/admin/profile`,
   `/admin/profile/security`, `/admin/profile/activity`, `/admin/notifications`,
   `/admin/system-configuration/audit-logs` (`apps/notifications/routes.py`). The two profile paths
   already redirect (**done**).

---

## 2. Decisions

| # | Decision | Recommendation | Trade-off |
|---|----------|----------------|-----------|
| D1 | Which UI to port | **Revised: NCC's component APIs on Angular Material, styled with PCW tokens.** The `shared/ui` kit (`ea-*`) was removed: it duplicated what NCC and Material already provide. Every form is reactive with NCC's validators; every dialog is its own component opened through `DialogService`. | One component set instead of two, and the NCC patterns transfer directly. The cost was a one-off port of every screen, done area by area on `feat/starter-port`. |
| D2 | Where GraphQL lives | **Every operation goes in a `store/entities/<area>/<entity>/<entity>.graphql.ts` file, built only from string constants (no function calls inside the template).** | Services become slightly more verbose, but `make validate-fe` can then check 100% of the API surface in CI. That is what stops the problem in finding 1 from returning. |
| D3 | State pattern | **Superseded by `docs/GRAPHQL_STORE_PLAN.md`: NCC's GraphqlService and store effects now.** Earlier, revised during Phase 1: one `ApiService` over static documents in `store/entities/**/*.graphql.ts`, with signals for screen state.** NCC's store-item effects were not ported: they expect the old `result.response.status` envelope, and no screen used them. The store-item reducer stays only as a cache for the reference registers. | One way to call the API, and `make validate-fe` sees every document, so a backend rename fails CI instead of failing at runtime. Signal services keep PCW's business rules (worksheets, hire chains). |
| D4 | Modules vs standalone | **Standalone components with an `<area>.routes.ts` per area** (NCC's file naming, without the NgModule wrapper). | The repo is on Angular 20 and the PCW pages are already standalone. Adding NgModules to match NCC exactly would be a step backwards. |
| D5 | Self-registration | **Leave it out.** The backend supports it (`register`, `validateRegistrationOtp`, `getRegistrationStatus`), but PCW is a staff system where accounts are created by invitation. | Easy to add later: the API already exists. |
| D6 | Translations | **Load translations from static files in `assets/i18n/*.json`.** The backend has no language or translation API. | Translators edit JSON in the repo rather than in an admin screen. |
| D7 | Optional backend modules | **Workflows: port only if PCW will use approvals. SSO client systems: defer.** SSO is disabled (`ENABLE_SSO_PROVIDER=False`), so its operations aren't in the schema. | Avoids building screens for features the business hasn't asked for. |

---

## 3. Target layout

```
src/app/
  app.routes.ts                  # root: guest routes + staff shell + not-found
  app-routes.staff.ts            # every authenticated area, lazy, guarded by permission
  guest/                         # login, forgot-password, set-password, mfa, consents
  layout/                        # shell, header (bell, theme, account menu), sidebar
  modules/
    operations/                  # rentals, work-log, breakdowns, maintenance (from pcw/pages)
    management/                  # customers, equipment, operators, invoices
    account/                     # my profile, security, activity, notifications
    user-management/             # users, roles & permissions
    audit/                       # audit logs, record history, login history, endpoint errors
    system-configuration/        # system settings, notifications, LDAP, attachments, currencies, work categories
    workflows/                   # only if D7 says yes
  store/
    index.ts, effects.ts, base.entity.ts, base.graphql.ts
    entities/store-item/         # the generic store, unchanged
    entities/<area>/<entity>/{<entity>.graphql.ts, <entity>.model.ts}
  services/                      # cross-cutting only: auth, storage, graphql, notification (toasts), theme, files
  shared/
    ui/                          # the PCW kit (unchanged role)
    components/                  # composite widgets used by 2+ modules
    pipes/ directives/ validators/ helpers/ constants/
```

Folders that go away: `src/app/pcw/` (split into `layout/` and `modules/`), `src/app/common/` (merged
into `shared/`), and dead `store/entities/*` slices.

---

## 4. Phases

Each phase ends with a green `ng build`, green `ng test`, and `make validate-fe` reporting 0 failures.
Sizes are relative (S/M/L).

**Status (branch `feat/starter-port`):** phases 0–7 done, one commit each. The production build passes and 199
GraphQL documents validate. Phase 8 is open until the decisions it needs are made. Screens built in phases 6 and 7 live at `/admin/system-configuration/*` and
`/admin/workflows/*`. `<pcw-workflow-panel>` is ready, but no PCW app declares a workflow yet.

### Phase 0: Safety net (S), before anything else

- [ ] **Backend:** make `_CONST_RE` in `apps/core/frontend_documents.py` accept an optional `gql` tag
      (`=\s*(?:gql\s*)?\``) and add a test case for the tagged form. One line plus a test.
- [ ] Rewrite `work-log.graphql.ts` so it builds queries from constants instead of `${page(...)}`
      (validator-friendly, per D2).
- [ ] Move the GraphQL out of `pcw/data/*.service.ts` (including `pcw-access`, `account`,
      `notification-inbox`) into `store/entities/**.graphql.ts`.
- [ ] Add `validate-fe` to the frontend CI (`.gitlab-ci.yml`): check out the backend, then run
      `make validate-fe FRONTEND_APP_DIR=…`.

### Phase 1: Clean up (M)

- [ ] Delete the 77 unreachable files (list: `python3 scripts/unreachable.py`, which is to be added
      along with this phase) and the dead `store/entities` slices (`location`, `reports-management`,
      `settings/moments`, `user-management/dashboard`, `notifications/operator-notification`, …).
- [ ] Delete `new_phases/`, `datatable-extract/` and `.agents/`. Keep anything still useful in `docs/`.
- [ ] Remove the calls to the non-existent language and translation API made on every start
      (`AppComponent.getLanguages`, `CustomTranslateLoader`); switch to the static loader (D6).
- [ ] Rewrite the live broken calls in `AuthService` / `UserManagementService` against the schema, or
      delete them if nothing uses them (`changePassword` is replaced by `AccountService`, **done**).
- [ ] Remove unused services: `dashboard`, `dialog`, `export-helper`, `fields`, `files`, `fingerprint`,
      `helper`, `medias-upload` (points at `/api/uploads`, which doesn't exist; use `/files/upload/`),
      `modal-service`, `terms`.
- [ ] Shrink `SharedModule` until nothing imports it, then delete it. Standalone components import
      what they use.
- [ ] Move `pcw/` into `layout/` and `modules/operations|management`. Split the routes into
      `app.routes.ts` and `app-routes.staff.ts`.
- [ ] Merge `common/interfaces` into `shared/`.

### Phase 2: Shell and account (M)

Starter source: `shared/components/app-layout/*`, `guest/user-profile`, `guest/change-password`,
`guest/login-history`.

| Screen | Backend | Status |
|---|---|---|
| Header: theme toggle, notification bell, account menu with photo and first name | `meQuery`, `getMyUnreadNotificationCount`, `getMyInAppNotificationsPageable`, `markInAppNotificationRead` | **done** |
| My profile (`/profile`, photo upload) | `updateMyProfile`, `/files/upload/`, `/files/download/` | **done** |
| Change password dialog | `changeMyPassword` | **done** |
| Notifications page (`/admin/notifications` deep link), all notifications, filter unread | `getMyInAppNotificationsPageable(unreadOnly)` | to do |
| Notification preferences (in profile) | `getMyNotificationPreferences`, `setMyNotificationPreference`, `getNotificationCategories` | to do |
| Security tab (`/admin/profile/security`): sessions, sign-out-everywhere, two-factor enrol/disable/recovery codes | `getMySessions`, `revokeMySession`, `revokeAllMySessions`, `beginMfaEnrollment`, `confirmMfaEnrollment`, `regenerateMfaRecoveryCodes`, `disableMfa` | to do |
| Activity tab (`/admin/profile/activity`): my login history and security events | `getMyLoginHistoryPageable`, `getMySecurityEventsPageable`, `getMyActivityPageable` | to do |
| Change email | `requestEmailChange`, `confirmEmailChange` | to do |
| Download my data / delete my account | `exportMyData`, `requestAccountDeletion`, `deleteMyAccount` | optional |
| Not-allowed page, module landing page | none | to do |

### Phase 3: Sign-in pages (`guest/`) (M)

Starter source: `guest/forgot-password`, `set-password`, `activate-account`, `check-your-email`,
`verify-otp`.

| Screen | Backend | Notes |
|---|---|---|
| Forgot password, then a "check your email" message | `requestPasswordReset` | The login page currently says "contact your administrator"; change it to a link. |
| Set password `/auth/set-password/:token` | `setPassword` | The same link is used for invitations, so this also covers the starter's *activate account*. |
| Two-factor code at login | OAuth token flow | **Exists** in `guest/login/login.component.ts` (`needsOtp`). |
| Forced password change after login | `meQuery.passwordChangeRequired`, `restrictionCode` 8015/8016 | New: a guard routes a restricted session to change-password before anything else. |
| Required two-factor enrolment | `meQuery.mfaEnrolmentRequired` | Same guard, routes to enrolment. |
| Accept updated terms | `pendingConsents`, `acceptConsents` | Same guard, shown as a blocking dialog. |
| Directory (LDAP) / other sign-in providers on login | `getSignInProviders`, `getPublicSettings` | Show only what the backend reports as enabled. |

### Phase 4: User management (L)

Starter source: `shared/components/institution-user-list`, `role-list`,
`modules/institution-settings/user-management-dashboard`. NCC source: `modules/user-management/{users,roles,permissions}`.

| Screen | Backend (permission) |
|---|---|
| Users list: search, filter by status, export | `getAllUsersPageable` (`can_view_users`), `exportUsers` (`can_export_users`) |
| Invite user, resend or cancel the invitation | `createUser`, `resendUserInvitation` (`can_create_user`), `cancelUserInvitation` (`can_delete_user`) |
| Edit, activate, deactivate, set account status | `updateUser`, `activateUser`, `deactivateUser`, `setUserAccountStatus` (`can_edit_user`) |
| Delete / restore | `deleteUser`, `restoreUser` (`can_delete_user`) |
| Assign roles | `assignRolesToUser` (`can_assign_user_roles`) |
| Security actions: reset password, force a password change, reset two-factor, sign out everywhere | `sendUserPasswordReset`, `requireUserPasswordChange` (`can_reset_user_password`), `resetUserMfa` (`can_reset_user_mfa`), `revokeUserSessions` (`can_revoke_user_sessions`) |
| User detail: profile, roles, consents, login history | `getUser`, `getUserConsents` (`can_view_users`), `getLoginHistoryPageable` |
| Roles list, create/edit/delete | `getAllRolesPageable`, `getRole` (`can_view_roles`), `createRole`, `updateRole`, `deleteRole` |
| Permission matrix per role | `getAllPermissionGroups`, `assignPermissionsToRole` (the `ea-permission-matrix` component already exists) |
| Import users from the directory | `pullLdapUsers` (`can_pull_ldap_users`) |

The schema doesn't state the permissions for `createRole`, `updateRole`, `deleteRole` and
`assignPermissionsToRole`; read them from `apps/rbac/permissions.py` before building the guards.

### Phase 5: Audit and monitoring (M)

Starter source: `modules/audit-trails/*`, `modules/error-tracking/*`.

| Screen | Backend (permission) |
|---|---|
| Audit dashboard (counters) | `getAuditStats` (`can_view_audit_logs` / `can_view_endpoint_logs`) |
| Audit log: filter by entity, actor, date; export | `getAuditLogsPageable`, `getAuditedEntities` (`can_view_audit_logs`), `exportAuditLogs` (`can_export_audit_logs`) |
| Record history (a "History" tab reusable on any detail page) | `getRecordHistory` |
| Login history and authentication events | `getLoginHistoryPageable`, `getAuthenticationEventsPageable` (`can_view_login_history`) |
| Endpoint errors (the starter's *error tracking*): list, resolve, resolve similar, reopen | `getEndpointLogsPageable` (`can_view_endpoint_logs`), `resolveEndpointError`, `resolveSimilarEndpointErrors`, `reopenEndpointError` (`can_manage_endpoint_logs`) |
| Error report recipients, send the report now | `getErrorReportRecipients`, `setErrorReportRecipients`, `sendErrorReportNow` |

The backend links to the endpoint-errors page as `/admin/system-configuration/audit-logs`; route it
there or add a redirect.

### Phase 6: System configuration (L)

Starter source: `modules/system-configuration/*`, `modules/institution-settings/{email-config-list,notification-template-list}`,
`shared/components/sms-config-list`.

| Screen | Backend (permission) |
|---|---|
| System settings (replaces the starter's *general configuration*) | `getSystemSettings`, `updateSystemSetting`, `resetSystemSetting` (`can_view/manage_system_settings`) |
| Email (SMTP) configurations, send a test | `getEmailConfigurations`, `create/update/deleteEmailConfiguration`, `testEmailConfiguration` (`can_manage_notification_config`) |
| SMS gateways, send a test | `getSmsConfigurations`, `getSmsProviders`, `create/update/deleteSmsConfiguration`, `testSmsConfiguration` |
| Notification templates | `getNotificationTemplates`, `create/update/deleteNotificationTemplate` |
| Notification log, resend | `getNotificationsPageable` (`can_view_notifications`), `resendNotification` (`can_resend_notification`) |
| Directory (LDAP) settings | `getLdapConfigs` (`can_view_ldap_config`), `create/update/deleteLdapConfig` (`can_manage_ldap_config`) |
| Attachment rules: allowed types, size, definitions; storage stats | `getAttachmentDefinitions`, `getAllowedFileExtensions`, `getAttachmentStats` (`can_view_attachment_settings`), `saveAttachmentDefinition`, `deleteAttachmentDefinition` |
| All files (admin) | `getAttachmentsPageable` (`can_view_all_attachments`) |
| Currencies, work categories, cash accounts | **exist** (`system-settings`); move under this area |

### Phase 7: Workflows / approvals (L, only if D7 says yes)

Starter source: `shared/components/approval-flow*`. NCC source: `modules/approvals/*` (inbox, record,
my submissions, workflows).

Backend: `getWorkflowsPageable`, `getWorkflow`, `getWorkflowTemplates`, `getWorkflowActionCatalog`,
`createWorkflow(FromTemplate)`, `updateWorkflow`, `saveWorkflowDesign`, `publishWorkflow`,
`revertWorkflowToDraft`, `archiveWorkflow`, `deleteWorkflow`, `getWorkflowItemsPageable`,
`getWorkflowEventsPageable`, `getEntityWorkflowState`, `startWorkflow`, `executeWorkflowAction`.
The starter's approval-flow, stage and successor-stage editing maps onto `saveWorkflowDesign`.

### Phase 8: Shared components, pipes, directives, services

Port only on first use by a module above, not up front. Below, "kit" meant a PCW `shared/ui` equivalent;
since D1 was revised, read it as the NCC component in `shared/components` (e.g. `app-data-table`, `app-counter-card`).

| Starter item | Action |
|---|---|
| modal-header, save-area, confirmation-dialog, empty-data, no-data, loader, progress-bar, tab-layout, pill-tabs | kit |
| paginated-data-table, tables | kit (`ea-data-table`) |
| dashboard-metric-group-card, cta-card, info, item-with-tip, view-details-item | kit (`ea-kpi-tile`, `ea-counter-card`, `ea-drawer-row`); port only any variant that's missing |
| app-layout (side-bar, top-nav, notification-list) | Phase 2 (largely **done**) |
| role-list, institution-user-list, sms-config-list, approval-flow(-list) | rebuilt as screens in Phases 4, 6 and 7 |
| attachment-chip, image-cropper-dialog | port with the kit (needed for attachment and photo flows) |
| custom-stepper, chip-tab-layout, filter-buttons, prev-next-btn, fill-btn | port only if a screen needs one |
| change-language | port once a second language is in `assets/i18n` (D6) |
| accessibility-menu | the frontend has `accesibility-widget`; keep one of the two and fix the spelling |
| custom-snackbar | covered by `NotificationService` toasts |
| flow-chart | Phase 7 workflow designer only |
| pdf-annotate, video-player, view-video-in-popup, folder-repository | drop (see Left out) |
| font-awesome-icon, `fa-icon.service`, starter SVG icon set (153 files) | drop: the kit's icon set covers this |
| Pipes `camelCaseSpace`, `enumSplit`, `splittext`, `decimal`, `markdown` | `enumSplit` is useful for backend enum labels (port). The rest duplicate existing pipes (`camelToTitleCase`, `split`, `number`); drop. Add `markdown` only if a screen renders markdown. |
| Directive `appHasPermission` | port as a standalone structural directive that reads `PcwAccessService.can()`, replacing the mix of `ngx-permissions` and helper calls |
| `countUp`, `appInviewPort`, `appScrollFade`, `appConditionalTooltip`, `destroy` | drop (`takeUntilDestroyed` replaces `destroy`) |
| Services `excel`, `graph-operation`, `loader-service`, `missing-translation.handler`, `registration` | `excel`: one export service already exists. `missing-translation.handler`: port with D6. Drop the rest. |
| `ngao.guard`, `auth-loader` | drop (NGAO has no backend; the boot screen replaces `auth-loader`) |

---

## Left out (no backend support)

None of these exist in the PCW backend schema. They're excluded from the port. Each needs a backend
app first if it's ever wanted.

| Starter feature | Starter location |
|---|---|
| Institutions, institution admins, institution categories | `system-configuration/{institution-list,institution-admin-list,institution-category-list}` |
| Sectors | `system-configuration/sector-list` |
| Departments, department users | `institution-settings/department-list` |
| Designations | `institution-settings/designations-list` |
| Locations / administrative areas | `institution-settings/locations` (also the dead `store/entities/location`) |
| Financial years | `system-configuration/financial-year` |
| Language and translation management | `system-configuration/language-translations` (replaced by static files, D6) |
| FAQ, user manuals | `system-configuration/user-manual-list` |
| Privacy policy editing | `system-configuration/privacy-policy`. The backend does track consent acceptance (Phase 3), but its documents aren't editable through the API. |
| System integration: external partners, data exchange log, integration dashboard | `modules/system-integration/*` |
| System reports, report configs and recipients, finance report | `modules/reports/*` |
| Folder repository (document folders with access control) | `shared/components/folder-repository` |
| Error *groups* with assignment and bulk status | `error-tracking/error-group-list`. Partly covered: Phase 5 ports endpoint errors with resolve and reopen; assignment and grouping have no API. |
| Editing which models are audited | `audit-trails/audit-configurations-list` (the backend offers `getAuditedEntities` read-only) |
| NGAO two-factor registration and verification, secured page | `guest/ngao-secured`, `ngao.guard` |
| "Book a demo" request | `uaa` store |
| Landing / marketing page | `modules/landing` (a staff system; PCW opens on the dashboard) |

Available in the backend but deliberately not ported: self-registration (D5) and SSO client systems (D7).

---

## 5. Definition of done for each ported screen

- Its GraphQL is in `store/entities/<area>/<entity>/<entity>.graphql.ts` and passes `make validate-fe`.
- Its route has a permission guard that uses the codes in the tables above. Nav items hide without the
  permission, matching the backend's `permissions=[…]`.
- It's built from `shared/components` and Angular Material, with reactive forms and NCC validators; each dialog
  is its own component opened through `DialogService`. It works in light and dark themes. It's usable at 375px width and
  by keyboard alone.
- Errors show the backend's message (from the response envelope `{status, code, message}`), never a
  generic "error occurred".
- It lives in its own folder as `name.component.{ts,html,scss}`; an inner page (list → detail) sits
  in a folder inside its parent's. No spec files.

## 6. Risks and open questions

- **Is the workflows module in scope for PCW (D7)?** This decides whether Phase 7 exists.
- **`rbac` mutations don't declare permissions in the schema.** Confirm them in `apps/rbac/permissions.py`
  before building role guards.
- **The Phase 1 moves touch the files with uncommitted work** (rental, breakdown, maintenance). Commit
  or stash that work before starting Phase 1.
- **The `validate-fe` fix is a backend change.** It belongs in the backend repo and needs its own commit.
