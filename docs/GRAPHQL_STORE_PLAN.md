# GraphQL gateway and store per entity (NCC pattern)

The working contract for moving every screen onto NCC's GraphQL and store pattern. A module is done in
one pass against the checklist below; `npm run validate:graphql` keeps it from sliding back.

## Rules

1. **One gateway.** `services/graphql.service.ts` (NCC's copy) is the only file that injects Apollo.
   Callers read the envelope themselves: `const result = response.data?.getX; if (result?.status) … else
   notification.errorMessage(result?.message)`.
2. **Store for tables and add/edit.** Lists are `app-data-table-pageable` (it loads itself); dialogs dispatch
   `createUpdateStoreItem`; the effect toasts, closes the dialog (`successMessage`) and upserts the row.
   Effects are fire-and-forget, as in NCC.
3. **One folder per entity:** `store/entities/<entity>/<entity>.graphql.ts` (flat, one folder per record type) (field strings + documents)
   and `<entity>.model.ts` (interfaces, `XSearch`, `xMapFunc`, `toXInput`, `fetchX(graphql)` for pickers).
4. **Shared shapes:** `store/base.entity.ts` (`BaseResponse<T>`, `BaseEntityResponse`, scalars) and
   `store/base.graphql.ts` (`responseField`, `pageField`, `auditFields`).
5. **Pure logic** lives in `shared/helpers/*.helper.ts`. There is no `shared/domain`.
6. **Session gates** (8015 finish sign-in, 8016 accept terms) are followed once, in the Apollo error link in
   `graphql.module.ts`, never at call sites.
7. Code several screens share goes in `services/<name>.service.ts` and calls GraphqlService. The stateful
   operations services (rental, work log, worksheet, maintenance) make dozens of calls whose callers already
   catch errors, so they use the helpers in `services/graphql-envelope.ts` (`queryPage`, `queryData`,
   `mutateRecord`…), which apply rule 1 once and throw an `OperationError` with the backend's message.
   Screens still check the status in place.
8. A register whose API owns a domain search (one term across reference, customer, site…) passes
   `searchFilterKey="search"` to the table instead of `searchFields`.

## Module checklist

- [ ] entity folders: `x.graphql.ts` + `x.model.ts`
- [ ] lists: `app-shared-layout` + `app-data-table-pageable`
- [ ] add/edit: NCC add component dispatching `createUpdateStoreItem`
- [ ] detail: store select + `getStoreItems`
- [ ] other calls: `graphqlService.query/mutate`, status checked in place
- [ ] no `ApiService`, `shared/domain` or `apollo-angular` import left in the module

## Phases

0. Foundation: GraphqlService, base files, NCC effects via GraphqlService, error link, guard script.
1. Management · 2. User management · 3. System configuration · 4. Audit · 5. Workflows ·
6. Account and notifications · 7. Operations (work-log grid and worksheet keep their own screens) ·
8. Guest and shared admin · 9. Delete `api.service.ts` and `shared/domain/`; strict guard in
`validate:graphql`. All done. `paginated-table/` stays: NCC has the same component and the dynamic form's
`paginated-select` uses it.
