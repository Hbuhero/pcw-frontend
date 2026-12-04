import {SearchFieldsDtoInput, SearchOperationType} from '../../../shared/interfaces/global-interfaces';
import {BaseEntityResponse, ISODateTime, Maybe} from '../../base.entity';

export interface Operator extends BaseEntityResponse {
  name?: string;
  phone?: string;
  deactivatedAt?: Maybe<ISODateTime>;
}

export interface OperatorInput {
  uid?: string;
  name?: string;
  phone?: string;
  active?: boolean;
}

/** Keys of the backend `OperatorFilterInput` (getOperatorPageable). */
export interface OperatorFilterInput {
  uid?: string;
  search?: string;
  includeInactive?: boolean;
}

export const OperatorSearch: SearchFieldsDtoInput[] = [
  {fieldName: 'name', searchType: SearchOperationType.Like},
  {fieldName: 'phone', searchType: SearchOperationType.Like},
];

export const OperatorMapFunc = (data: Operator) => ({
  ...data,
  id: data?.id ?? data?.uid,
  modPhone: data?.phone || '—',
  modStatus: data?.active === false ? 'Inactive' : 'Active',
});

/** The OperatorInput for an operator, with the given changes (e.g. `{active: false}` to deactivate). */
export function toOperatorInput(operator: Operator, changes: OperatorInput = {}): OperatorInput {
  const trim = (text?: string) => text?.trim() ?? '';
  return {uid: operator?.uid, name: trim(operator?.name), phone: trim(operator?.phone), ...changes};
}
