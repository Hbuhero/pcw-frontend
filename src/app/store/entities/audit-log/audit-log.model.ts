import {SearchFieldsDtoInput, SearchOperationType} from '../../../shared/interfaces/global-interfaces';
import {Option} from '../../../shared/components/dynamic-forms-components/field.interface';

export interface AuditLog {
  id?: string;
  uid: string;
  actorUid: string | null;
  actorEmail: string;
  actorName: string;
  action: string;
  entity: string;
  appLabel: string;
  modelName: string;
  objectUid: string | null;
  objectRepr: string;
  changes: unknown;
  requestId: string;
  ipAddress: string | null;
  userAgent: string;
  createdAt: string;
}

export interface AuditStats {
  actionsToday: number;
  actionsTotal: number;
  actorsToday: number;
  loginsToday: number;
  failedLoginsToday: number;
  errorsToday: number;
  unresolvedErrors: number;
}

const words = (value: string): string => (value ?? '').replace(/([a-z])([A-Z])/g, '$1 $2');

export const AUDIT_ACTION_OPTIONS: Option[] = ['Created', 'Updated', 'SoftDeleted', 'Restored', 'Deactivated', 'Activated', 'Deleted']
  .map(action => ({value: action, name: words(action)}));

export const AuditLogSearch: SearchFieldsDtoInput[] = [
  {fieldName: 'objectRepr', searchType: SearchOperationType.Like},
  {fieldName: 'actorEmail', searchType: SearchOperationType.Like},
  {fieldName: 'actorName', searchType: SearchOperationType.Like},
  {fieldName: 'requestId', searchType: SearchOperationType.Like},
];

export const AuditLogMapFunc = (log: AuditLog) => ({
  ...log,
  id: log?.id ?? log?.uid,
  modBy: log?.actorName || log?.actorEmail || 'The system',
  modAction: words(log?.action),
  modRecord: log?.objectRepr || '—',
});
