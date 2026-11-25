# Phase 05 — business_settings

**Decision:** update the existing app. Retain the currency catalogue and add WorkCategory. Depends on phase 01.

## Models

Both models inherit BaseModel; inherited fields are not repeated.

<!-- TODO: Integrate institution ownership and category-code uniqueness with your institution implementation. -->

| Model | Business fields and constraints |
| --- | --- |
| `Currency` | `code: Text(3)`, `name: Text`, `symbol: Text?`, `decimal_places: Int`. Globally unique uppercase code; use inherited active state. Domain FKs can target unique code. |
| `WorkCategory` | `code: Text`, `name: Text`, `minimum_base_minutes: Int?`, `maximum_base_minutes: Int?`, `archived_at: DateTime?`. Nonblank code/name; nonnegative bounds; maximum greater than minimum when both supplied. |

## Queries

`getCurrencyPageable(filters, pageable)`, `getCurrency(uid)`, `getWorkCategoryPageable(filters, pageable)` and `getWorkCategory(uid)`. Category filters include archived state; results provide reference ranges and historical definitions.

## Mutations

| Mutation | Business inputs and rule |
| --- | --- |
| `saveCurrency` | `uid?`, supplied catalogue fields. Create requires code/name/decimal places; update changes supplied fields. Freeze referenced code/precision. |
| `deactivateCurrency` | `uid`; use inherited lifecycle method, preserve history and exclude from new selections. Adapt old delete behaviour. |
| `saveWorkCategory` | `uid?`, supplied category fields. Create requires code/name; bounds are optional. On update preserve referenced code, meaning and bounds; display-name corrections are allowed. |
| `archiveWorkCategory` | `uid`; preserve historical references, exclude from new selections. |

## Rules and conversion

Seed HALF_DAY, FULL_DAY and DAY_NIGHT with null bounds until approved. Ranges use inclusive minimum/exclusive maximum; they never infer category, remaining work, completion or charges. Changed semantics require a new record. Existing plans retain archived definitions.

Resolve currency strings before adding FKs. Storage at numeric(18,2) supports at most two decimal places; reject unsupported precision until storage is explicitly expanded. Do not silently round currency values. Review Full day with three actual hours and inactive historical references.
