import {CellChip} from '../../shared/components/data-table/data-table.model';

export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'BLOCKED';

export interface UserRow {
  uid: string; email: string; firstName: string; middleName: string; lastName: string; fullName: string | null; phone: string;
  accountType: string | null; authProvider: string | null; accountStatus: AccountStatus | null; isActive: boolean;
  mfaEnabled: boolean; invitationPending: boolean | null; deleted: boolean; lastLogin: string | null; dateJoined: string;
  roles: Array<{uid: string; name: string}> | null;
}

export interface UserDetail extends UserRow {
  gender: 'MALE' | 'FEMALE' | null; dateOfBirth: string | null; photo: string; isVerified: boolean; mustChangePassword: boolean;
  passwordChangedAt: string | null; invitedAt: string | null; updatedAt: string | null; mfaRecoveryCodesRemaining: number | null;
  pendingConsents: string[] | null; hasPassword: boolean | null;
}

export interface RoleChoice { uid: string; name: string; description: string; isSystem: boolean; }

export function userName(user: Pick<UserRow, 'fullName' | 'firstName' | 'lastName' | 'email'>): string {
  return user.fullName || [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email;
}

/** One status per account, in the order an administrator cares about. */
export function userStatus(user: UserRow): CellChip {
  if (user.deleted) return {label: 'Deleted', tone: 'neutral'};
  if (user.invitationPending) return {label: 'Invited', tone: 'amber'};
  if (user.accountStatus === 'BLOCKED') return {label: 'Blocked', tone: 'rose'};
  if (user.accountStatus === 'SUSPENDED') return {label: 'Suspended', tone: 'rose'};
  if (!user.isActive) return {label: 'Inactive', tone: 'neutral'};
  return {label: 'Active', tone: 'green'};
}

/** The list's status filter, as UserFilterInput. */
export const STATUS_FILTERS: Record<string, Record<string, unknown>> = {
  all: {}, active: {isActive: true, accountStatus: 'ACTIVE', invitationPending: false}, invited: {invitationPending: true},
  suspended: {accountStatus: 'SUSPENDED'}, blocked: {accountStatus: 'BLOCKED'}, inactive: {isActive: false}, deleted: {deleted: true},
};
