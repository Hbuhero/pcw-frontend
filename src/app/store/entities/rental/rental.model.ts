import {StoreItem} from '../store-item/store-item.model';
import {Option} from '../../../shared/components/dynamic-forms-components/field.interface';

export type RentalPeriodType = 'OPEN_ENDED' | 'FIXED';
export type RentalPreviewStatus = 'ACTIVE' | 'ENDED' | 'COMPLETED' | 'CANCELLED';
export type RentalPaymentMode = 'THROUGH_COMPANY' | 'PAID_ON_SITE';
export type RentalWorkLogState = 'COMPLETE' | 'PARTIAL' | 'MISSING' | 'NOT_DUE' | 'UNKNOWN';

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
  reference: string;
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
  workLogState: RentalWorkLogState;
  missingEquipmentLogs: number;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export interface RentalCustomerChoice {uid:string;name:string;phone:string;email:string;}
export interface RentalEquipmentChoice {
  uid:string;code:string;name:string;referenceDailyRate:number|null;currency:string;rateVersion:number;
  catalogueRate?:string|null;availableForAssignment?:boolean|null;retired?:boolean;committedPeriods?:Array<{start:string;end:string|null}>;
}

export interface RentalDraftItem {equipmentUid:string;rateVersion:number;reviewedDailyRate?:string|null;reviewedCurrencyCode?:string;}
export interface CreateRentalDraft {
  currencyCode?:string;customerUid:string;siteName:string;siteAddress:string;periodType:RentalPeriodType;
  startDate:string;endDate:string|null;paymentMode:RentalPaymentMode;notes:string;
  items:RentalDraftItem[];idempotencyKey:string;
}

/** Read-only frontend detail records. The backend will supply these datasets independently. */
export interface RentalDetailWorkLog {
  uid:string;itemUid:string;workDate:string;plannedDate:string;originalEquipmentCode:string;actualEquipmentCode:string;
  originalEquipmentName?:string;actualEquipmentName?:string;
  operatorName:string;category:string;actualMinutes:number;expectedMinutes:number;nightMinutes?:number;
  extensionMinutes:number;mode:'NORMAL'|'INTERRUPTED'|'CONTINUATION';continuationOfUid:string|null;
  correctedAt:string|null;correctionActor:string|null;correctionReason:string|null;
}
export interface RentalDetailBreakdown {
  uid:string;title:string;itemUid:string;equipmentCode:string;equipmentName:string;replacementName:string|null;occurredAt:string;description:string;
  repairStatus:'OPEN'|'UNDER_REPAIR'|'REPAIRED';expectedMinutes:number|null;remainingMinutes:number|null;
  replacementCode:string|null;replacementUid:string|null;replacementActive:boolean;
}
export interface RentalDetailReplacement {
  uid:string;itemUid:string;originalCode:string;currentCode:string;currentName:string;
  /** The machine this one took over from: the original, or an earlier replacement. */
  previousName:string;startedAt:string;endedAt:string|null;breakdownUid:string;breakdownTitle:string|null;current:boolean;
}
export interface RentalDetailPreview {
  logs:RentalDetailWorkLog[];
  breakdowns:RentalDetailBreakdown[];
  replacements:RentalDetailReplacement[];
  billingRevision:number;
  invoiceCount:number;
  billingReady:boolean|null;
  futureEntryCount:number;
}

/** A rental as the API returns it (`RENTAL_FIELDS`). */
export interface RentalResponse extends Omit<RentalPreview, 'id' | 'endDate' | 'paymentMode' | 'items' | 'version'> {
  title?: string; plannedEndDate: string | null; operatorPaymentMode: RentalPreview['paymentMode'];
  items: Array<{uid: string; equipmentUid: string; equipmentCode: string; equipmentName: string; agreedDailyRate: string | null; currencyCode: string; hirePeriods?: RentalItemHire[]}>;
}

/** The screens' rental: people know a rental by customer and site, so the title leads; the RNT reference stays for search. */
export function toRentalPreview(raw: RentalResponse): RentalPreview {
  return {
    ...raw, id: raw.uid, reference: raw.title || raw.reference, endDate: raw.plannedEndDate, paymentMode: raw.operatorPaymentMode,
    items: raw.items.map(item => ({...item, agreedDailyRate: item.agreedDailyRate === null ? null : Number(item.agreedDailyRate), currency: item.currencyCode, rateVersion: 0})),
    workLogState: raw.workLogState || 'UNKNOWN', missingEquipmentLogs: raw.missingEquipmentLogs || 0, version: 0,
  };
}

/** Keys match the backend `RentalFilterInput.status`. */
export const RENTAL_STATUS_OPTIONS: Option[] = [
  {value: 'ACTIVE', name: 'Active'}, {value: 'ENDED', name: 'Ended'}, {value: 'CANCELLED', name: 'Cancelled'},
];

export function rentalWorkState(row: RentalPreview): string {
  if (row.workLogState === 'UNKNOWN') return 'Unavailable';
  if (row.workLogState === 'NOT_DUE') return 'Not due';
  if (row.missingEquipmentLogs) return `${row.missingEquipmentLogs} ${row.missingEquipmentLogs === 1 ? 'equipment log' : 'equipment logs'} due`;
  return 'Up to date';
}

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
    modWorkLog: rentalWorkState(row),
  };
};
