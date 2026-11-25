import {StoreItem} from '../store-item/store-item.model';

export type MaintenanceStatus='SCHEDULED'|'IN_PROGRESS'|'COMPLETED'|'CANCELLED';
export type MaintenanceType='INSPECTION'|'SERVICE'|'REPAIR'|'OTHER';
export type MaintenanceReleaseDecision='KEEP_UNAVAILABLE'|'REQUEST_RELEASE';

export interface MaintenanceEvent {
  uid:string;at:string;author:string;action:'SCHEDULED'|'REVISED'|'STARTED'|'COMPLETED'|'CANCELLED';note:string;
}

/** Frontend preview record; separate from rental work logs and customer billing. */
export interface MaintenanceTask extends StoreItem {
  uid:string;reference:string;equipmentUid:string;equipmentCode:string;equipmentName:string;
  type:MaintenanceType;title:string;dueDate:string;assigneeUid:string|null;assigneeName:string|null;
  notes:string;incidentUid:string|null;status:MaintenanceStatus;
  scheduledAt:string;startedAt:string|null;completedAt:string|null;cancelledAt:string|null;
  performedWork:string|null;costAmount:number|null;costCurrency:string;
  releaseDecision:MaintenanceReleaseDecision|null;history:MaintenanceEvent[];version:number;
}

export interface MaintenanceDraft {
  currencyCode?:string;
  equipmentUid:string;type:MaintenanceType;title:string;dueDate:string;assigneeUid:string|null;
  notes:string;incidentUid:string|null;idempotencyKey:string;
}
