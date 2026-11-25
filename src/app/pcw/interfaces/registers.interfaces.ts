import {Decimal, ISODateTime, Maybe, RecordDates, UUID} from './common.interfaces';

export interface RegisterAudit { createdByName: Maybe<string>; updatedByName: Maybe<string>; }
export interface Customer extends RecordDates, RegisterAudit {
  name: string; phone: string; email: string; address: string; identificationReference: string; tin: string; archivedAt: Maybe<ISODateTime>;
}
export interface CustomerInput {
  name?: Maybe<string>; phone?: Maybe<string>; email?: Maybe<string>; address?: Maybe<string>; identificationReference?: Maybe<string>; tin?: Maybe<string>;
}
export interface CustomerFilterInput { uid?: Maybe<UUID>; search?: Maybe<string>; includeArchived?: Maybe<boolean>; }
export interface Equipment extends RecordDates, RegisterAudit {
  code: string; name: string; description: string; dailyRate: Decimal; currency: string; archivedAt: Maybe<ISODateTime>;
}
export interface EquipmentInput {
  code?: Maybe<string>; name?: Maybe<string>; description?: Maybe<string>; dailyRate?: Maybe<Decimal>; currency?: Maybe<string>;
}
export interface EquipmentFilterInput { uid?: Maybe<UUID>; search?: Maybe<string>; currency?: Maybe<string>; includeArchived?: Maybe<boolean>; }
export interface EquipmentAvailability {
  equipmentUid: Maybe<UUID>; code: Maybe<string>; name: Maybe<string>; currency: Maybe<string>; evaluatedAt: Maybe<ISODateTime>;
  operationallyReady: Maybe<boolean>; physicallyHeld: Maybe<boolean>; availableForAssignment: Maybe<boolean>;
  currentUnavailabilityReason: Maybe<string>; currentRentalNumber: Maybe<string>;
  currentRentalItemUid: Maybe<UUID>; currentEquipmentAssignmentUid: Maybe<UUID>;
}
export interface EquipmentUnavailability extends RecordDates {
  equipmentUid: Maybe<UUID>; equipmentCode: Maybe<string>; startedAt: ISODateTime; endedAt: Maybe<ISODateTime>; reason: string; notes: string;
}
export interface EquipmentUnavailabilityInput {
  equipmentUid: UUID; startedAt: ISODateTime; endedAt?: Maybe<ISODateTime>; reason: string; notes?: Maybe<string>;
}
export interface Operator extends RecordDates, RegisterAudit { name: string; phone: string; active: boolean; deactivatedAt: Maybe<ISODateTime>; }
export interface OperatorInput { name?: Maybe<string>; phone?: Maybe<string>; }
export interface OperatorFilterInput { uid?: Maybe<UUID>; search?: Maybe<string>; includeInactive?: Maybe<boolean>; }
export type CashAccountKind = 'BANK' | 'CASH' | 'MOBILE_MONEY';
export interface CashAccount extends RecordDates, RegisterAudit { name: string; accountType: Maybe<CashAccountKind>; currency: string; isActive: boolean; }
export interface CashAccountInput { name?: Maybe<string>; accountType?: Maybe<CashAccountKind>; currency?: Maybe<string>; }
export interface CashAccountFilterInput { uid?: Maybe<UUID>; search?: Maybe<string>; accountType?: Maybe<CashAccountKind>; currency?: Maybe<string>; includeInactive?: Maybe<boolean>; }
export interface Currency extends RecordDates, RegisterAudit { code: string; name: string; symbol: string; decimalPlaces: number; active: boolean; }
export interface CurrencyInput { code?: Maybe<string>; name?: Maybe<string>; symbol?: Maybe<string>; decimalPlaces?: Maybe<number>; active?: Maybe<boolean>; }
export interface CurrencyFilterInput { uid?: Maybe<UUID>; search?: Maybe<string>; includeInactive?: Maybe<boolean>; }
