import {REGISTER_DEFINITIONS} from '../../../pcw/data/registers';
import {ReferenceApi} from '../../../pcw/reference/reference-api.model';
import {StoreItemEntity} from '../store-item/store-item.model';
import {OperatorInput} from './operator.model';

/** Current backend operation names consumed by PcwApiService. */
export const OPERATOR_API: ReferenceApi<OperatorInput> = {
  entity: StoreItemEntity.operator,
  definition: REGISTER_DEFINITIONS.operators,
  toInput: value => ({name: String(value['name'] ?? '').trim(), phone: String(value['phone'] ?? '').trim()}),
};
