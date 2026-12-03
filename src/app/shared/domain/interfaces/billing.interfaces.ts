import {Decimal, ISODate, Maybe, NullableList, UUID} from './common.interfaces';
import {ShiftType, WorkShift} from './workdays.interfaces';
/** Server-calculated billing only; this module implements no charge formulas. */
export interface BillingWorkGroup {
  rootUid: Maybe<UUID>; type: Maybe<ShiftType>; workDate: Maybe<ISODate>; actualMinutes: Maybe<number>;
  expectedMinutes: Maybe<number>; billableUnits: Maybe<Decimal>; contributions: Maybe<WorkShift[]>;
}
export interface BillingItem {
  rentalItemUid: Maybe<UUID>; currency: Maybe<string>; dayMinutes: Maybe<number>; dayUnits: Maybe<Decimal>;
  nightMinutes: Maybe<number>; nightUnits: Maybe<Decimal>; extensionMinutes: Maybe<number>; extensionUnits: Maybe<Decimal>;
  totalUnits: Maybe<Decimal>; dailyRate: Maybe<Decimal>; subtotal: Maybe<Decimal>; groups: Maybe<BillingWorkGroup[]>;
}
export interface BillingSummary {
  rentalUid: Maybe<UUID>; currency: Maybe<string>; billingRevision: Maybe<number>; items: Maybe<BillingItem[]>;
  subtotal: Maybe<Decimal>; provisional: Maybe<boolean>; warnings: NullableList<string>;
  unfinishedRootUids: NullableList<UUID>; readyForCompletion: Maybe<boolean>;
}
