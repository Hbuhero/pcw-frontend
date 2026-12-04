import {StoreItem} from '../store-item/store-item.model';
import {Option} from '../../../shared/components/dynamic-forms-components/field.interface';
import {darDate} from '../../../shared/helpers/operational-date.helper';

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

/** A task as the API returns it (`MAINTENANCE_FIELDS`). */
export interface MaintenanceResponse extends Omit<MaintenanceTask, 'id' | 'type' | 'incidentUid' | 'costAmount' | 'costCurrency' | 'scheduledAt' | 'releaseDecision' | 'history' | 'version'> {
  taskType: MaintenanceTask['type']; breakdownUid: string | null; currencyCode: string; createdAt: string; costAmount: string | null;
}

export function toMaintenanceTask(raw: MaintenanceResponse): MaintenanceTask {
  return {...raw, id: raw.uid, type: raw.taskType, incidentUid: raw.breakdownUid, costAmount: raw.costAmount === null ? null : Number(raw.costAmount),
    costCurrency: raw.currencyCode, scheduledAt: raw.createdAt, releaseDecision: null, history: [], version: 0};
}

/** Keys match the backend `MaintenanceFilterInput`. */
export const MAINTENANCE_STATUS_OPTIONS: Option[] = [
  {value: 'SCHEDULED', name: 'Upcoming'}, {value: 'IN_PROGRESS', name: 'In progress'}, {value: 'COMPLETED', name: 'Completed'}, {value: 'CANCELLED', name: 'Cancelled'},
];
export const MAINTENANCE_TYPE_OPTIONS: Option[] = [
  {value: 'INSPECTION', name: 'Inspection'}, {value: 'SERVICE', name: 'Service'}, {value: 'REPAIR', name: 'Repair'}, {value: 'OTHER', name: 'Other'},
];

/** Scheduled work past its local due date reads as overdue. */
export function maintenanceState(row: Pick<MaintenanceTask, 'status' | 'dueDate'>): string {
  if (row.status === 'SCHEDULED' && row.dueDate < darDate()) return 'Overdue';
  return MAINTENANCE_STATUS_OPTIONS.find(option => option.value === row.status)?.name ?? row.status;
}

export const MaintenanceMapFunc = (raw: MaintenanceResponse) => {
  const row = toMaintenanceTask(raw);
  return {
    ...row,
    modType: MAINTENANCE_TYPE_OPTIONS.find(option => option.value === row.type)?.name ?? row.type,
    modEquipment: [row.equipmentCode, row.equipmentName].filter(Boolean).join(' · '),
    modState: maintenanceState(row),
    modAssignee: row.assigneeName || 'Unassigned',
  };
};
