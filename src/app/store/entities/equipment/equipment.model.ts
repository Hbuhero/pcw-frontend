import {SearchFieldsDtoInput, SearchOperationType} from '../../../shared/interfaces/global-interfaces';
import {BaseEntityResponse, Decimal, ISODateTime, Maybe, UUID} from '../../base.entity';

export interface Equipment extends BaseEntityResponse {
  code?: string;
  name?: string;
  description?: string;
  dailyRate?: Decimal;
  currency?: string;
}

export interface EquipmentInput {
  uid?: string;
  code?: string;
  name?: string;
  description?: string;
  dailyRate?: Maybe<Decimal>;
  currency?: Maybe<string>;
  active?: boolean;
}

/** Keys of the backend `EquipmentFilterInput` (getEquipmentPageable). */
export interface EquipmentFilterInput {
  uid?: string;
  search?: string;
  currency?: string;
  includeInactive?: boolean;
}

/** One row of getEquipmentAvailabilityPageable: readiness and possession at a moment. */
export interface EquipmentAvailability {
  equipmentUid: Maybe<UUID>; code: Maybe<string>; name: Maybe<string>; currency?: Maybe<string>; evaluatedAt: Maybe<ISODateTime>;
  operationallyReady: Maybe<boolean>; physicallyHeld?: Maybe<boolean>; availableForAssignment: Maybe<boolean>;
  hired?: Maybe<boolean>; onHire?: Maybe<boolean>; hireRentalNumber?: Maybe<string>;
  currentUnavailabilityReason: Maybe<string>; currentRentalNumber: Maybe<string>;
  currentRentalItemUid: Maybe<UUID>; currentHirePeriodUid?: Maybe<UUID>;
}

export interface EquipmentUnavailability extends BaseEntityResponse {
  equipmentUid?: Maybe<UUID>; equipmentCode?: Maybe<string>; startedAt: ISODateTime; endedAt: Maybe<ISODateTime>; reason: string; notes: string;
}

export interface EquipmentUnavailabilityInput {
  equipmentUid: UUID; startedAt: ISODateTime; endedAt?: Maybe<ISODateTime>; reason: string; notes?: Maybe<string>;
}

export const EquipmentSearch: SearchFieldsDtoInput[] = [
  {fieldName: 'code', searchType: SearchOperationType.Like},
  {fieldName: 'name', searchType: SearchOperationType.Like},
];

export const EquipmentMapFunc = (data: Equipment) => ({
  ...data,
  id: data?.id ?? data?.uid,
  modRate: data?.dailyRate ? `${data.currency ?? ''} ${data.dailyRate}`.trim() : '—',
  modStatus: data?.active === false ? 'Inactive' : 'Active',
});

/** The EquipmentInput for equipment, with the given changes (e.g. `{active: false}` to archive). */
export function toEquipmentInput(equipment: Equipment, changes: EquipmentInput = {}): EquipmentInput {
  const trim = (text?: string | null) => text?.trim() ?? '';
  const rate = trim(equipment?.dailyRate).replace(/,/g, '');
  return {
    uid: equipment?.uid,
    code: trim(equipment?.code),
    name: trim(equipment?.name),
    description: trim(equipment?.description),
    dailyRate: rate || null,
    currency: trim(equipment?.currency) || null,
    ...changes,
  };
}
