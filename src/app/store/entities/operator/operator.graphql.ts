import {REGISTER_DEFINITIONS} from '../../../shared/domain/registers';
import {ReferenceApi} from '../../../shared/components/reference/reference-api.model';
import {StoreItemEntity} from '../store-item/store-item.model';
import {OperatorInput} from './operator.model';

/** Current backend operation names consumed by PcwApiService. */
export const OPERATOR_API: ReferenceApi<OperatorInput> = {
  entity: StoreItemEntity.operator,
  definition: REGISTER_DEFINITIONS.operators,
  toInput: value => ({name: String(value['name'] ?? '').trim(), phone: String(value['phone'] ?? '').trim()}),
};
