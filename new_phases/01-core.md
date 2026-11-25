# Phase 01 — core

**Decision:** reuse `apps.core`, its existing `BaseModel`, utilities, GraphQL envelopes, decorators and exceptions. No new model base or primary-key conversion.

## Models

Every concrete model in the remaining phases inherits BaseModel. Reuse its primary key, public UUID, timestamps, actor fields, active/deleted flags and lifecycle methods. This phase adds no concrete table.

<!-- TODO: Integrate institution context and authorization helpers with your institution implementation. -->

## Query and mutation contracts

No public domain endpoints. Provide shared conventions:

- Lists/history use `get<Entity>Pageable`; detail uses `get<Entity>`; other queries also start with `get`.
- Generic create/update uses `save<Entity>`. Omitted `uid` selects create; a nonempty UID selects update. Unknown UID fails; explicit null/blank UID is invalid.
- Use one GraphQL input with optional `uid` and branch-specific fields. On create, check required fields using `Utils.empty_and_null_checker` before calling a typed create service. On update, apply only supplied fields and validate explicit null/empty values. Check trimmed text separately.
- Reuse Response, Page, validators, context helpers, permission decorators and exceptions. Allowlist search/sort fields. Pass the actor explicitly; owning services enforce permissions independently of resolvers.

## Rules and delivery

Use exact decimal arithmetic, supported currency precision, integer minutes and the established business timezone. Lifecycle states are constrained text; categories are records. Use database constraints and protected relationships; validate cross-record rules under row locks and commit related writes atomically.

Use BaseModel lifecycle methods to keep flags, timestamps and actors consistent. Reference archival preserves linked history; work entries are voided and issued financial records corrected through domain operations. Inherited deletion helpers are not public business APIs.

Review required create inputs, partial updates, explicit null, unknown UID and permissions during implementation. This phase adds no concrete infrastructure subsystem.
