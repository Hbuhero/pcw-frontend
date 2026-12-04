import {SearchFieldsDtoInput, SearchOperationType} from '../../../shared/interfaces/global-interfaces';
import {Option} from '../../../shared/components/dynamic-forms-components/field.interface';

export interface EndpointLog {
  id?: string;
  uid: string;
  requestId: string;
  kind: string;
  operationName: string;
  method: string;
  path: string;
  userEmail: string;
  statusCode: number;
  level: string;
  durationMs: number;
  errorType: string;
  errorMessage: string;
  traceback: string;
  variables: unknown;
  isResolved: boolean;
  resolvedAt: string | null;
  resolutionNote: string;
  createdAt: string;
  resolvedByName: string | null;
}

export interface ReportRecipient {
  uid: string;
  userUid: string;
  userName: string;
  userEmail: string;
}

export const REQUEST_KIND_OPTIONS: Option[] = [{value: 'Query', name: 'Query'}, {value: 'Mutation', name: 'Mutation'}, {value: 'Rest', name: 'REST'}];

export const EndpointLogSearch: SearchFieldsDtoInput[] = [
  {fieldName: 'operationName', searchType: SearchOperationType.Like},
  {fieldName: 'errorType', searchType: SearchOperationType.Like},
  {fieldName: 'errorMessage', searchType: SearchOperationType.Like},
  {fieldName: 'path', searchType: SearchOperationType.Like},
];

export const EndpointLogMapFunc = (log: EndpointLog) => ({
  ...log,
  id: log?.id ?? log?.uid,
  modError: `${log?.errorType || 'Error'}: ${log?.errorMessage || ''}`.slice(0, 140),
  modOperation: log?.operationName || `${log?.method ?? ''} ${log?.path ?? ''}`.trim() || '—',
  modUser: log?.userEmail || '—',
  modState: log?.isResolved ? 'Resolved' : 'Open',
});

/** Variables as readable JSON, or nothing when there were none. */
export function variablesText(value: unknown): string {
  if (!value || (typeof value === 'object' && !Object.keys(value as object).length)) return '';
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
}
