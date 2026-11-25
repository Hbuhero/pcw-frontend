# Phase 14 — payments

**Decision:** update `apps.payments`; retain CashAccount and add receipts after payment policies are confirmed. No receipt model was found. Depends on phases 05 and 13.

## Models

Both models inherit BaseModel. Reuse inherited actor/timestamp/lifecycle fields; do not add a second account active flag.

<!-- TODO: Integrate institution ownership, financial query/write authorization, account uniqueness and cross-record ownership checks with your institution implementation. -->

| Model | Business fields |
| --- | --- |
| `CashAccount` | `name: Text`, `account_type: BANK/CASH/MOBILE_MONEY`, `currency: FK Currency(code)`. Use inherited active state; preserve existing account-name/currency uniqueness until integration. |
| `Receipt` | `invoice: FK`, `cash_account: FK`, `received_at: DateTime`, `amount: Money`, `currency: FK Currency(code)`, `external_reference: Text?`, `equipment_allocation: Money?`, `operator_allocation: Money?`. Positive amount; nonnegative confirmed allocations reconcile to total. Posted rows are immutable. |

Single-invoice receipts follow the current minimum design. Multi-invoice/unapplied funds need a payment-plus-allocation decision before migration. Refund/reversal representation remains a policy gate. BaseModel deletion/deactivation must not silently remove posted receipts from balances.

## Queries

`getCashAccountPageable(filters, pageable)`, `getCashAccount(uid)`, `getReceiptPageable(filters, pageable)`, `getReceipt(uid)` and `getInvoiceBalance(invoiceUid)`. Receipt filters include invoice/date range; balances derive from final amounts and valid posted allocations. Do not aggregate incompatible currencies.

## Mutations

| Mutation | Business inputs and behaviour |
| --- | --- |
| `saveCashAccount` | `uid?`, supplied account fields. Create requires name/type/currency; update modifies supplied values. Currency cannot change after financial use. |
| `deactivateCashAccount` / `activateCashAccount` | `uid`; inherited lifecycle methods. Inactive accounts reject new receipts but retain history. |
| `recordReceipt` | `invoiceUid, cashAccountUid, receivedAt, amount, currencyCode`; optional external reference/approved allocations. Lock account/document, recheck compatibility and post atomically. Posted money has no generic update branch. |

## Rules, gates and conversion

Invoice/account/receipt currencies must be compatible. Paid-on-site operator payments are not company receipts. Through-company operator funds remain distinct from equipment revenue. Receipt posting does not change invoice source calculations.

Agree operator allocation, overpayments, allowed invoice state, reversals/refunds and correction authority before dependent writes. Do not edit posted amounts or turn overpayment into negative equipment revenue.

Map account currency strings and reconcile legacy is_active into inherited active state. Retain historical field-payment confirmations as evidence, not company receipts; any replacement confirmation model awaits attribution policy. Review currency/account rejection and equipment/operator balance reconciliation.
