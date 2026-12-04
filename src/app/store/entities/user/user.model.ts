import {SearchFieldsDtoInput, SearchOperationType} from '../../../shared/interfaces/global-interfaces';
import {Validators} from '@angular/forms';
import {FieldConfig, FieldType, Option} from '../../../shared/components/dynamic-forms-components/field.interface';

export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'BLOCKED';
export type Gender = 'MALE' | 'FEMALE';

export interface User {
  id?: string;
  uid: string;
  email: string;
  firstName: string;
  middleName: string;
  lastName: string;
  fullName: string | null;
  phone: string;
  accountType: string | null;
  authProvider: string | null;
  accountStatus: AccountStatus | null;
  isActive: boolean;
  mfaEnabled: boolean;
  invitationPending: boolean | null;
  deleted: boolean;
  lastLogin: string | null;
  dateJoined: string;
  roles: Array<{uid: string; name: string}> | null;
}

export interface UserDetail extends User {
  gender: Gender | null;
  dateOfBirth: string | null;
  photo: string;
  isVerified: boolean;
  mustChangePassword: boolean;
  passwordChangedAt: string | null;
  invitedAt: string | null;
  updatedAt: string | null;
  mfaRecoveryCodesRemaining: number | null;
  pendingConsents: string[] | null;
  hasPassword: boolean | null;
}

/** What `createUser` takes (CreateUserInput). */
export interface CreateUserInput {
  firstName: string;
  middleName?: string | null;
  lastName: string;
  email: string;
  phone?: string | null;
  roleUids?: string[];
  sendInvitation?: boolean;
}

/** The person-details part of `updateUser` and `updateMyProfile`. */
export interface PersonDetails {
  firstName: string;
  middleName: string;
  lastName: string;
  phone: string;
  gender: Gender | null;
  dateOfBirth: string | null;
}

export const GENDER_OPTIONS: Option[] = [{value: 'MALE', name: 'Male'}, {value: 'FEMALE', name: 'Female'}];

export const UserSearch: SearchFieldsDtoInput[] = [
  {fieldName: 'firstName', searchType: SearchOperationType.Like},
  {fieldName: 'lastName', searchType: SearchOperationType.Like},
  {fieldName: 'email', searchType: SearchOperationType.Like},
  {fieldName: 'phone', searchType: SearchOperationType.Like},
];

export function userName(user: Pick<User, 'fullName' | 'firstName' | 'lastName' | 'email'>): string {
  return user.fullName || [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email;
}

/** One status per account, in the order an administrator cares about. */
export function userStatus(user: User): {label: string; tone: string} {
  if (user.deleted) return {label: 'Deleted', tone: 'neutral'};
  if (user.invitationPending) return {label: 'Invited', tone: 'amber'};
  if (user.accountStatus === 'BLOCKED') return {label: 'Blocked', tone: 'rose'};
  if (user.accountStatus === 'SUSPENDED') return {label: 'Suspended', tone: 'rose'};
  if (!user.isActive) return {label: 'Inactive', tone: 'neutral'};
  return {label: 'Active', tone: 'green'};
}

export const UserMapFunc = (data: User) => ({
  ...data,
  id: data?.id ?? data?.uid,
  modName: userName(data),
  modRoles: (data?.roles ?? []).map((role) => role.name).join(', ') || '—',
  modStatus: userStatus(data).label,
  modMfa: data?.mfaEnabled ? 'On' : 'Off',
});

/** Trimmed person details, with null for an unset date (UpdateUserInput / UpdateProfileInput). */
export function toPersonDetails(value: Partial<Record<keyof PersonDetails, unknown>>): PersonDetails {
  const text = (key: keyof PersonDetails) => String(value?.[key] ?? '').trim();
  return {
    firstName: text('firstName'),
    middleName: text('middleName'),
    lastName: text('lastName'),
    phone: text('phone'),
    gender: (value?.gender as Gender | null) || null,
    dateOfBirth: text('dateOfBirth') || null,
  };
}

/** The person-details fields, shared by an administrator's edit and My profile. */
export function personDetailsFields(): FieldConfig[] {
  const required = [{message: 'Field is required', validator: Validators.required, name: 'required'}];
  return [
    {type: FieldType.input, inputType: 'text', label: 'First Name', key: 'firstName', validations: required, rowClass: 'col-span-12 md:col-span-6'},
    {type: FieldType.input, inputType: 'text', label: 'Last Name', key: 'lastName', validations: required, rowClass: 'col-span-12 md:col-span-6'},
    {type: FieldType.input, inputType: 'text', label: 'Middle Name', key: 'middleName', rowClass: 'col-span-12 md:col-span-6'},
    {type: FieldType.input, inputType: 'tel', label: 'Phone', key: 'phone', rowClass: 'col-span-12 md:col-span-6'},
    {type: FieldType.select, label: 'Gender', key: 'gender', options: GENDER_OPTIONS, rowClass: 'col-span-12 md:col-span-6'},
    {type: FieldType.date, label: 'Date of Birth', key: 'dateOfBirth', rowClass: 'col-span-12 md:col-span-6'},
    {type: FieldType.button, label: 'Save', rowClass: 'col-span-12'},
  ];
}
