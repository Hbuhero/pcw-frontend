import {ISODate, ISODateTime, Maybe, NullableList, RecordDates, UUID} from './common.interfaces';
export type ShiftType = 'DAY' | 'NIGHT' | 'EXTENSION';
export type WorkStatus = 'OPEN' | 'INTERRUPTED' | 'CLOSED';
export type FieldPaymentStatus = 'UNKNOWN' | 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';
export interface FieldPaymentConfirmation extends RecordDates {
  status: Maybe<FieldPaymentStatus>; operatorUid: Maybe<UUID>; operatorName: Maybe<string>; confirmedAt: Maybe<ISODateTime>; notes: string;
}
export interface WorkShift extends RecordDates {
  type: Maybe<ShiftType>; workStatus: Maybe<WorkStatus>; rentalItemUid: Maybe<UUID>; workDayUid: Maybe<UUID>; workDate: Maybe<ISODate>;
  equipmentAssignmentUid: Maybe<UUID>; equipmentUid: Maybe<UUID>; equipmentCode: Maybe<string>; operatorUid: Maybe<UUID>; operatorName: Maybe<string>;
  continuationOfUid: Maybe<UUID>; causedByBreakdownUid: Maybe<UUID>; groupExpectedMinutes: Maybe<number>; groupRemainingMinutes: Maybe<number>;
  actualMinutes: number; expectedMinutes: Maybe<number>; startedAt: Maybe<ISODateTime>; endedAt: Maybe<ISODateTime>;
  closureReason: string; correctionReason: string; voidedAt: Maybe<ISODateTime>; voidReason: string; version: number;
}
export interface WorkDay extends RecordDates {
  rentalUid: Maybe<UUID>; workDate: ISODate; notes: string; version: number; actualMinutes: Maybe<number>;
  shifts: NullableList<WorkShift>; fieldPaymentConfirmations: NullableList<FieldPaymentConfirmation>;
}
export interface WorkShiftInput {
  rentalItemUid: UUID; equipmentAssignmentUid: UUID; operatorUid: UUID; type: ShiftType; actualMinutes: number;
  expectedMinutes?: Maybe<number>; continuationOfUid?: Maybe<UUID>; relatedShiftUid?: Maybe<UUID>; causedByBreakdownUid?: Maybe<UUID>;
  startedAt?: Maybe<ISODateTime>; endedAt?: Maybe<ISODateTime>;
}
export interface RecordWorkDayInput { rentalUid: UUID; workDate: ISODate; expectedBillingRevision: number; notes?: Maybe<string>; shifts?: Maybe<WorkShiftInput[]>; }
export interface AddWorkShiftInput extends WorkShiftInput { workDayUid: UUID; expectedBillingRevision: number; }
export interface UpdateWorkShiftInput extends WorkShiftInput { uid: UUID; expectedVersion: number; expectedBillingRevision: number; reason?: Maybe<string>; }
export interface ShiftCommandInput { uid: UUID; expectedVersion: number; expectedBillingRevision: number; reason?: Maybe<string>; }
export interface MoveWorkShiftInput extends ShiftCommandInput { targetWorkDate: ISODate; }
export interface CloseShiftGroupInput extends ShiftCommandInput { closureReason: string; }
export interface ConfirmFieldOperatorPaymentInput { workDayUid: UUID; operatorUid: UUID; status: FieldPaymentStatus; notes?: Maybe<string>; }
