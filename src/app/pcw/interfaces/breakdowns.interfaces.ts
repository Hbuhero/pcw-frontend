import {Decimal, ISODateTime, Maybe, NullableList, RecordDates, UUID} from './common.interfaces';
export type RepairStatus = 'OPEN' | 'UNDER_REPAIR' | 'REPAIRED';
export interface RepairRecord extends RecordDates {
  incidentUid: Maybe<UUID>; description: string; performedAt: ISODateTime; cost: Decimal; currency: string; reference: string; correctionReason: string; version: number;
}
export interface BreakdownIncident extends RecordDates {
  repairStatus: Maybe<RepairStatus>; equipmentUid: Maybe<UUID>; equipmentCode: Maybe<string>; equipmentName: Maybe<string>;
  equipmentAssignmentUid: Maybe<UUID>; rentalUid: Maybe<UUID>; rentalItemUid: Maybe<UUID>; affectedShiftUid: Maybe<UUID>;
  replacementAssignmentUid: Maybe<UUID>; operatorUid: Maybe<UUID>; unavailablePeriodUid: Maybe<UUID>; repairs: NullableList<RepairRecord>;
  occurredAt: ISODateTime; description: string; requiredRepairs: string; repairCompletedAt: Maybe<ISODateTime>;
  returnedToSiteAt: Maybe<ISODateTime>; readyForWorkAt: Maybe<ISODateTime>; capturedActualMinutes: Maybe<number>; capturedExpectedMinutes: Maybe<number>;
  correctionReason: string; version: number;
}
export interface ReportBreakdownInput {
  equipmentUid: UUID; occurredAt: ISODateTime; description: string; equipmentAssignmentUid?: Maybe<UUID>;
  rentalItemUid?: Maybe<UUID>; operatorUid?: Maybe<UUID>; requiredRepairs?: Maybe<string>;
}
export interface ReportWorkBreakdownInput extends ReportBreakdownInput {
  affectedShiftUid: UUID; capturedActualMinutes: number; capturedExpectedMinutes: number; expectedBillingRevision: number; expectedShiftVersion: number;
}
export interface RepairCommandInput { incidentUid: UUID; expectedVersion: number; }
export interface CorrectBreakdownInput {
  uid: UUID; expectedVersion: number; reason: string; expectedBillingRevision?: Maybe<number>; description?: Maybe<string>; requiredRepairs?: Maybe<string>; occurredAt?: Maybe<ISODateTime>;
}
export interface RecordRepairInput extends RepairCommandInput { description: string; performedAt: ISODateTime; cost: Decimal; currency?: Maybe<string>; reference?: Maybe<string>; }
export interface CorrectRepairRecordInput {
  uid: UUID; expectedVersion: number; reason: string; description?: Maybe<string>; performedAt?: Maybe<ISODateTime>; cost?: Maybe<Decimal>; currency?: Maybe<string>; reference?: Maybe<string>;
}
export interface MarkMilestoneInput extends RepairCommandInput { occurredAt?: Maybe<ISODateTime>; }
