import {StoreItem} from '../store-item/store-item.model';
import {Option} from '../../../shared/components/dynamic-forms-components/field.interface';

export type RentalPeriodType = 'OPEN_ENDED' | 'FIXED';
export type RentalPreviewStatus = 'ACTIVE' | 'ENDED' | 'COMPLETED' | 'CANCELLED';
export type RentalPaymentMode = 'THROUGH_COMPANY' | 'PAID_ON_SITE';
/** What can be done to an active rental; each opens the rental action dialog. */
export type RentalAction = 'EXTEND' | 'CANCEL' | 'END' | 'RELEASE' | 'RETURN';

export interface RentalPreviewItem {
  uid: string;
  equipmentUid: string;
  equipmentCode: string;
  equipmentName: string;
  agreedDailyRate: number | null;
  currency: string;
  rateVersion: number;
  /** Every machine that has worked this item, from the API's hire periods. */
  hirePeriods?: RentalItemHire[];
}

export interface RentalItemHire {
  uid: string;
  equipmentUid: string;
  equipmentCode: string;
  equipmentName: string;
  startDate: string;
  endDate: string | null;
  substitute: boolean;
  breakdownUid: string | null;
  breakdownTitle: string | null;
}

export interface RentalPreview extends StoreItem {
  uid: string;
  /** The RNT-year-number the register shows; the record's search handle. */
  reference: string;
  /** The display title the register shows ("customer · site"); falls back to the reference when unset. */
  title: string;
  customerUid: string;
  customerName: string;
  siteName: string;
  siteAddress: string;
  periodType: RentalPeriodType;
  startDate: string;
  endDate: string | null;
  status: RentalPreviewStatus;
  paymentMode: RentalPaymentMode;
  notes: string;
  items: RentalPreviewItem[];
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface RentalCustomerChoice {uid:string;name:string;phone:string;email:string;}
/** Read-only detail records built on the client from the rental's hire periods. */
export interface RentalDetailReplacement {
  uid:string;itemUid:string;originalCode:string;currentCode:string;currentName:string;
  /** The machine this one took over from: the original, or an earlier replacement. */
  previousName:string;startedAt:string;endedAt:string|null;breakdownTitle:string|null;current:boolean;
}
export interface RentalDetailPreview {
  replacements:RentalDetailReplacement[];
  billingRevision:number;
  invoiceCount:number;
}

/** A rental as the API returns it (`RENTAL_FIELDS`). */
export interface RentalResponse extends Omit<RentalPreview, 'id' | 'endDate' | 'paymentMode' | 'items' | 'version' | 'title'> {
  title?: string; plannedEndDate: string | null; operatorPaymentMode: RentalPreview['paymentMode'];
  items: Array<{uid: string; equipmentUid: string; equipmentCode: string; equipmentName: string; agreedDailyRate: string | null; currencyCode: string; hirePeriods?: RentalItemHire[]}>;
}

/** The screens' rental: the RNT reference is the stable id people search on, while the title ("customer · site") leads the UI. */
export function toRentalPreview(raw: RentalResponse): RentalPreview {
  return {
    ...raw, id: raw.uid, reference: raw.reference, title: raw.title || raw.reference, endDate: raw.plannedEndDate, paymentMode: raw.operatorPaymentMode,
    items: raw.items.map(item => ({...item, agreedDailyRate: item.agreedDailyRate === null ? null : Number(item.agreedDailyRate), currency: item.currencyCode, rateVersion: 0})),
    version: 0,
  };
}

/** A machine as the add form's equipment picker returns it (`EQUIPMENT_CHOICE_FIELDS`). */
export interface RentalEquipmentOption {
  uid: string;
  code: string;
  name: string;
  /** Decimal string; null when the catalogue has no price for it. */
  dailyRate: string | null;
  currency: string | null;
  active: boolean;
}

/** The add form's values, dates already `YYYY-MM-DD`. */
export interface RentalFormValue {
  customerUid: string;
  siteName: string;
  siteAddress?: string | null;
  startDate: string;
  plannedEndDate?: string | null;
  operatorPaymentMode: RentalPaymentMode;
  notes?: string | null;
}

/**
 * The backend `RentalInput` for a new rental. Each item sends the catalogue rate the person saw, so the
 * server refuses the save if the price changed in between instead of silently agreeing a different rate.
 */
export function toRentalInput(value: RentalFormValue, equipment: RentalEquipmentOption[]) {
  return {
    customerUid: value.customerUid,
    siteName: (value.siteName || '').trim(),
    siteAddress: (value.siteAddress || '').trim(),
    startDate: value.startDate,
    plannedEndDate: value.plannedEndDate || null,
    operatorPaymentMode: value.operatorPaymentMode,
    notes: (value.notes || '').trim(),
    items: equipment.map((machine) => ({
      equipmentUid: machine.uid,
      reviewedDailyRate: machine.dailyRate,
      reviewedCurrencyCode: machine.currency,
    })),
  };
}

export const RENTAL_PAYMENT_OPTIONS: Option[] = [
  {value: 'THROUGH_COMPANY', name: 'Through company'},
  {value: 'PAID_ON_SITE', name: 'Paid on site'},
];

/** Keys match the backend `RentalFilterInput.status`. */
export const RENTAL_STATUS_OPTIONS: Option[] = [
  {value: 'ACTIVE', name: 'Active'}, {value: 'ENDED', name: 'Ended'}, {value: 'CANCELLED', name: 'Cancelled'},
];

export function rentalEquipmentSummary(row: RentalPreview): string {
  const names = row.items.slice(0, 2).map(item => item.equipmentCode).join(', ');
  return row.items.length > 2 ? `${names} +${row.items.length - 2}` : names || 'No equipment';
}

export const RentalMapFunc = (raw: RentalResponse) => {
  const row = toRentalPreview(raw);
  return {
    ...row,
    modReference: raw.reference,
    modCustomer: [row.customerName, row.siteName].filter(Boolean).join(' · '),
    modEquipment: `${rentalEquipmentSummary(row)} (${row.items.length} ${row.items.length === 1 ? 'item' : 'items'})`,
    modEnd: row.endDate ?? 'Ongoing',
    modStatus: row.status.charAt(0) + row.status.slice(1).toLowerCase(),
  };
};
