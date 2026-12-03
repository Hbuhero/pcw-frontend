import {Decimal, ISODate, ISODateTime, Maybe, NullableList, RecordDates, UUID} from './common.interfaces';
export type RentalStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type OperatorPaymentMode = 'FIELD_DIRECT' | 'OFFICE_COLLECTION';
export interface OperatorAssignment {
  uid: UUID; effectiveFrom: ISODateTime; effectiveUntil: Maybe<ISODateTime>; createdAt: ISODateTime;
  operatorUid: Maybe<UUID>; operatorName: Maybe<string>;
}
export interface EquipmentAssignment extends RecordDates {
  equipmentUid: Maybe<UUID>; equipmentCode: Maybe<string>; equipmentName: Maybe<string>; replacesAssignmentUid: Maybe<UUID>;
  effectiveFrom: ISODateTime; effectiveUntil: Maybe<ISODateTime>; equipmentReleasedAt: Maybe<ISODateTime>; reason: string; version: number;
}
export interface RentalItem extends RecordDates {
  dailyRateSnapshot: Decimal; currency: string; startDate: ISODate; status: Maybe<RentalStatus>;
  completionWorkDate: Maybe<ISODate>; completedAt: Maybe<ISODateTime>; cancelledAt: Maybe<ISODateTime>; cancellationReason: string; version: number;
  equipmentAssignments: NullableList<EquipmentAssignment>; operatorAssignments: NullableList<OperatorAssignment>;
}
export interface Rental extends RecordDates {
  number: string; customerUid: Maybe<UUID>; customerName: Maybe<string>; startDate: ISODate; status: Maybe<RentalStatus>;
  currency: string; billingRuleVersion: string; billingRevision: number; operatorPaymentMode: Maybe<OperatorPaymentMode>;
  completionWorkDate: Maybe<ISODate>; completedAt: Maybe<ISODateTime>; cancelledAt: Maybe<ISODateTime>; cancellationReason: string;
  notes: string; version: number; items: NullableList<RentalItem>;
}
export interface RentalFilterInput { search?: Maybe<string>; status?: Maybe<string>; customerUid?: Maybe<UUID>; equipmentUid?: Maybe<UUID>; }
export interface RentalItemInput { equipmentUid: UUID; operatorUid: UUID; startDate?: Maybe<ISODate>; }
export interface CreateRentalInput { customerUid: UUID; startDate: ISODate; operatorPaymentMode: OperatorPaymentMode; items: RentalItemInput[]; notes?: Maybe<string>; }
export interface RentalCommandInput { expectedVersion: number; }
export interface UpdateRentalMetadataInput extends RentalCommandInput { expectedBillingRevision?: Maybe<number>; operatorPaymentMode?: Maybe<OperatorPaymentMode>; notes?: Maybe<string>; }
export interface AddRentalItemInput extends RentalCommandInput { expectedBillingRevision: number; equipmentUid: UUID; operatorUid: UUID; startDate?: Maybe<ISODate>; }
export interface AssignRentalOperatorInput extends RentalCommandInput { expectedBillingRevision: number; rentalItemUid: UUID; operatorUid: UUID; effectiveAt: ISODateTime; }
export interface ReplaceRentalEquipmentInput extends RentalCommandInput {
  expectedBillingRevision: number; rentalItemUid: UUID; currentEquipmentAssignmentUid: UUID; replacementEquipmentUid: UUID; effectiveAt: ISODateTime;
  operatorUid?: Maybe<UUID>; reason?: Maybe<string>; breakdownUid?: Maybe<UUID>; expectedBreakdownVersion?: Maybe<number>;
}
export interface CancelRentalInput extends RentalCommandInput { expectedBillingRevision: number; reason: string; }
export interface CompleteRentalInput extends RentalCommandInput {
  expectedBillingRevision: number; completionWorkDate: ISODate; acknowledgedUnfinishedRootUids: Array<Maybe<UUID>>;
}
export interface RentalItemCommandInput extends RentalCommandInput { rentalItemUid: UUID; }
export interface CancelRentalItemInput extends RentalItemCommandInput { expectedBillingRevision: number; reason: string; }
export interface CompleteRentalItemInput extends RentalItemCommandInput { expectedBillingRevision: number; completionWorkDate: ISODate; acknowledgedUnfinishedRootUids: Array<Maybe<UUID>>; }
export interface ReopenRentalItemInput extends RentalItemCommandInput { expectedBillingRevision: number; equipmentUid?: Maybe<UUID>; }
export interface ReleaseRentalEquipmentInput extends RentalCommandInput { equipmentAssignmentUid: UUID; }
