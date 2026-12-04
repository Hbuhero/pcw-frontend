import {SearchFieldsDtoInput, SearchOperationType} from '../../../shared/interfaces/global-interfaces';
import {Option} from '../../../shared/components/dynamic-forms-components/field.interface';
import {enumLabel} from '../../../shared/helpers/format';

export interface LoginHistory {
  id: string;
  loggedInAt: string;
  ipAddress: string;
  browser: string;
  os: string;
  device: string;
  provider: string;
  isNewDevice: boolean;
  userUid: string;
  userName: string;
  userEmail: string;
  label: string;
}

export interface AuthEvent {
  id?: string;
  uid: string;
  email: string;
  eventType: string;
  status: string;
  ipAddress: string;
  userAgent: string;
  errorMessage: string;
  requestId: string;
  createdAt: string;
  userUid: string | null;
  userName: string | null;
}

const words = (value: string): string => (value ?? '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());

export const AUTH_EVENT_OPTIONS: Option[] = [
  'TokenGenerated', 'TokenRefreshed', 'TokenRevoked', 'FailedLogin', 'AccountLocked', 'Registered', 'Invited', 'PasswordChanged',
  'PasswordResetRequested', 'PasswordResetCompleted', 'MfaEnabled', 'MfaDisabled', 'MfaFailed', 'MfaReset', 'MfaRecoveryCodeUsed',
  'SessionRevoked', 'SessionsRevoked', 'EmailChanged', 'ConsentGranted',
].map(event => ({value: event, name: words(event)}));

export const LoginHistorySearch: SearchFieldsDtoInput[] = [
  {fieldName: 'ipAddress', searchType: SearchOperationType.Like},
  {fieldName: 'browser', searchType: SearchOperationType.Like},
  {fieldName: 'device', searchType: SearchOperationType.Like},
];

export const LoginHistoryMapFunc = (login: LoginHistory) => ({
  ...login,
  modPerson: login?.userName || login?.userEmail || '—',
  modDevice: login?.label || [login?.browser, login?.os].filter(Boolean).join(' on ') || '—',
  modNewDevice: login?.isNewDevice ? 'New device' : '',
});

export const AuthEventSearch: SearchFieldsDtoInput[] = [
  {fieldName: 'email', searchType: SearchOperationType.Like},
  {fieldName: 'ipAddress', searchType: SearchOperationType.Like},
];

export const AuthEventMapFunc = (event: AuthEvent) => ({
  ...event,
  id: event?.id ?? event?.uid,
  modEvent: words(event?.eventType),
  modPerson: event?.userName || event?.email || '—',
  modStatus: enumLabel(event?.status),
});
