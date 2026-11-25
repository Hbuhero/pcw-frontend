import {StoreItem} from '../store-item/store-item.model';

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
