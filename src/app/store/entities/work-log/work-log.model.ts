import {StoreItem} from '../store-item/store-item.model';

export type WorkLogMode='NORMAL'|'BREAKDOWN'|'RESUME';
export type WorkCategory=string;
export type WorkLogStatus='RECORDED'|'INTERRUPTED'|'RESUMED';

/** Frontend preview shape; all hour inputs are saved as integer quarter-hour minutes. */
export interface WorkLogRecord extends StoreItem {
  categoryName?:string;originalEquipmentName?:string;actualEquipmentName?:string;dayMinutes?:number;nightMinutes?:number;plannedWorkDayUid?:string;plannedDate?:string;assignmentUid?:string;voidedAt?:string|null;
  uid:string;rentalUid:string;rentalReference:string;customerName:string;itemUid:string;
  originalEquipmentUid:string;originalEquipmentCode:string;actualEquipmentUid:string;actualEquipmentCode:string;
  operatorUid:string;operatorName:string;workDate:string;mode:WorkLogMode;category:WorkCategory;
  expectedCategory:WorkCategory|null;actualMinutes:number;extensionMinutes:number;expectedExtensionMinutes:number;
  incidentUid:string|null;rootUid:string|null;expectedComplete:boolean;notes:string;status:WorkLogStatus;
  correctedAt:string|null;correctionActor:string|null;correctionReason:string|null;
  createdAt:string;updatedAt:string;version:number;
}

export interface WorkLogIncident extends StoreItem {
  expectedCategoryName?:string;title?:string;workDate?:string|null;equipmentName?:string;replacementEquipmentName?:string|null;actualMinutes?:number;plannedWorkDayUid?:string;readyForWorkAt?:string|null;
  uid:string;rentalUid:string;itemUid:string;rootUid:string;equipmentUid:string;equipmentCode:string;
  occurredAt:string;description:string;expectedCategory:WorkCategory;expectedExtensionMinutes:number;
  repairReady:boolean;repairStatus:'OPEN'|'UNDER_REPAIR'|'REPAIRED';expectedComplete:boolean;
  replacementEquipmentUid:string|null;replacementEquipmentCode:string|null;
  replacementStartedAt:string|null;replacementEndedAt:string|null;
  assignments:WorkLogAssignment[];repairUpdates:WorkLogRepairUpdate[];version:number;
}

export interface WorkLogAssignment {
  equipmentReleasedAt?:string|null;originalEquipmentName?:string;equipmentName?:string;breakdownTitle?:string|null;
  uid:string;originalEquipmentUid:string;originalEquipmentCode:string;equipmentUid:string;equipmentCode:string;
  effectiveFrom:string;effectiveUntil:string|null;author:string;reason:string;endNotes:string|null;
}

export interface WorkLogRepairUpdate {
  uid:string;recordedAt:string;author:string;status:'OPEN'|'UNDER_REPAIR'|'REPAIRED';note:string;
  costAmount:number|null;costCurrency:string;
}

export interface WorkLogDraft {
  idempotencyKey:string;expectedRevision:number|null;mode:WorkLogMode;workDate:string;rentalUid:string;itemUid:string;
  operatorUid:string;category:WorkCategory;actualMinutes:number;extensionMinutes:number;
  /** Normal hours per shift; actualMinutes is their sum. */
  dayMinutes:number;nightMinutes:number;
  expectedCategory:WorkCategory|null;expectedExtensionMinutes:number;incidentUid:string|null;
  performer:'ORIGINAL'|'REPLACEMENT';expectedComplete:boolean;notes:string;incidentTime:string;
  /** The breakdown's short name, shown wherever it is listed. */
  incidentTitle?:string;
}

export interface WorkLogExpectedItem {
  unfinishedBreakdownUid?:string|null;originalEquipmentName?:string;actualEquipmentName?:string;
  rentalUid:string;rentalReference:string;customerName:string;itemUid:string;originalEquipmentUid:string;
  originalEquipmentCode:string;actualEquipmentUid:string;actualEquipmentCode:string;replacement:boolean;
}
