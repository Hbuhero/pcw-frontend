# Phase 13 — billing

**Decision:** retain `apps.billing`, replace obsolete hour-based calculations and add invoices. Current previews use five-hour reclassification and extension-to-day conversions incompatible with selected categories. Depends on phases 09–11; receipt integration follows phase 14.

## Models — provisional pending financial policies

Every model below inherits BaseModel, including source links and billing claims.

<!-- TODO: Integrate institution ownership, financial query/write authorization and document-reference uniqueness with your institution implementation. -->

| Model | Business fields |
| --- | --- |
| `Invoice` | `rental: FK`, `reference: Text`, `currency: FK Currency(code)`, `source_billing_revision: Int`, `calculation_policy_version: Text`, `status: DRAFT/FINALISED`, `computed_equipment_amount: Money`, `operator_amount: Money?`, `override_amount: Money?`, `override_reason: Text?`, `override_actor: FK User?`, `finalised_at: DateTime?`, `customer_agreement_snapshot: JSON`, `calculation_inputs: JSON`. |
| `InvoiceLine` | `invoice: FK`, `rental_item: FK`, `charge_component: Text`, `quantity: Decimal`, `unit_rate: Money`, `calculated_amount: Money`, `calculation_inputs: JSON`. Precision/components await pricing policy. |
| `InvoiceLineSource` | `invoice_line: FK`, `planned_work_day: FK`, `charge_component: Text`, `source_inputs: JSON`. Unique line/plan/component. |
| `BilledWorkClaim` | `planned_work_day: FK`, `charge_component: Text`, `invoice_line: FK`. Proposed unique plan/component for finalised whole-component billing. |

Confirm consumption policy before creating the claim model. Partial-period invoices may cover different planned days; splitting the same component requires quantity-allocation rules. Inherited soft-delete helpers cannot release finalised source claims or erase documents.

## Queries

| Query | Purpose |
| --- | --- |
| `getBillingPreview(rentalUid, period?)` | Read-only server calculation from selected categories/original prices; explain inputs and blockers. |
| `getBillingEligibility(rentalUid)` | Missing prices, unfinished obligations, billed sources and policy gaps. |
| `getInvoicePageable(filters, pageable)` / `getInvoice(uid)` | Documents/detail and permitted balances after phase 14. |
| `getInvoiceLinePageable(invoiceUid, pageable)` / `getInvoiceLine(uid)` | Calculated components and source obligations. |

Rental completion review may consume eligibility; it cannot reuse old item-terminal/hour assumptions. Financial access is separate from work-log visibility.

## Mutations

| Mutation | Business inputs and behaviour |
| --- | --- |
| `saveInvoice` | `uid?`, rental/approved period as applicable. Create requires rental UID and prepares a server-calculated draft. Update resolves an existing DRAFT, applies supplied permitted inputs and recalculates/replaces its lines/sources atomically. Clients do not supply authoritative totals. |
| `setInvoiceOverride` | `invoiceUid, amount, reason`; separately authorised, DRAFT only; retain computed values and actor. |
| `finaliseInvoice` | `invoiceUid`; lock rental/document, recalculate or reject a stale draft, recheck eligibility/source claims and freeze snapshots/lines. Create claims atomically. |

## Rules, gates and conversion

Rental billing revision and calculation-policy identity are billing provenance, not shared optimistic-lock inputs. Finalisation compares stored source facts with current facts inside its transaction; do not accept an unexplained draft total. Reissuing a finalised invoice is rejected.

One obligation is counted once across resumes. Substitute prices, repairs and category reference ranges never introduce charges automatically. Unknown operator amounts stay unresolved. Mixed currencies need an agreed split/conversion policy.

Confirm category/night prices, extension pooling/rounding, operator attribution, incomplete work, overrides, partial billing and post-issue corrections before enabling dependent writes. Finalised invoices cannot change through later source edits. Do not invent tax, discounts or ledger rules.

No invoice model was found in inspected source; confirm deployed data before deciding import needs. Review stale drafts, competing finalisation and A=3 h/B=7 h fulfilling one obligation. Keep old previews only as labelled historical compatibility, not authoritative new billing.
