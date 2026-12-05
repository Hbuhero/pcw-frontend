import {SearchFieldsDtoInput, SearchOperationType} from '../../../shared/interfaces/global-interfaces';
import {BaseEntityResponse, ISODateTime, Maybe} from '../../base.entity';
import {dateOnly} from '../../../shared/helpers/format';

/** A machine the operator can operate (OperatorType.equipments). */
export interface OperatorEquipment {
  uid: string;
  code: string;
  name: string;
  active: boolean;
}

export interface Operator extends BaseEntityResponse {
  name?: string;
  phone?: string;
  dateOfBirth?: Maybe<string>;
  licenceNumber?: Maybe<string>;
  nextOfKinName?: string;
  nextOfKinPhone?: string;
  equipments?: OperatorEquipment[];
  deactivatedAt?: Maybe<ISODateTime>;
}

export interface OperatorInput {
  uid?: string;
  name?: string;
  phone?: string;
  dateOfBirth?: string | null;
  licenceNumber?: string | null;
  nextOfKinName?: string | null;
  nextOfKinPhone?: string | null;
  /** The full set; omit to keep the operator's equipment unchanged. */
  equipmentUids?: string[];
  active?: boolean;
}

/** Keys of the backend `OperatorFilterInput` (getOperatorPageable). */
export interface OperatorFilterInput {
  uid?: string;
  search?: string;
  /** Only operators qualified to operate this equipment. */
  equipmentUid?: string;
  includeInactive?: boolean;
}

export const OperatorSearch: SearchFieldsDtoInput[] = [
  {fieldName: 'name', searchType: SearchOperationType.Like},
  {fieldName: 'phone', searchType: SearchOperationType.Like},
  {fieldName: 'licenceNumber', searchType: SearchOperationType.Like},
];

export const OperatorMapFunc = (data: Operator) => ({
  ...data,
  id: data?.id ?? data?.uid,
  modPhone: data?.phone || '—',
  modDateOfBirth: dateOnly(data?.dateOfBirth),
  modLicence: data?.licenceNumber || '—',
  modEquipment: (data?.equipments ?? []).map((equipment) => equipment.code).join(', ') || '—',
  modStatus: data?.active === false ? 'Inactive' : 'Active',
});

/**
 * The OperatorInput for an operator, with the given changes (e.g. `{active: false}` to deactivate).
 * An unset licence / next of kin goes as null ("keep"), never '' — the backend refuses to clear them,
 * so deactivating an operator registered before those details existed still works.
 */
export function toOperatorInput(operator: Operator, changes: OperatorInput = {}): OperatorInput {
  const trim = (text?: Maybe<string>) => text?.trim() ?? '';
  return {
    uid: operator?.uid,
    name: trim(operator?.name),
    phone: trim(operator?.phone),
    dateOfBirth: trim(operator?.dateOfBirth) || null,
    licenceNumber: trim(operator?.licenceNumber) || null,
    nextOfKinName: trim(operator?.nextOfKinName) || null,
    nextOfKinPhone: trim(operator?.nextOfKinPhone) || null,
    ...changes,
  };
}
