import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {RegisterDefinition} from '../../domain/registers';

/** Existing backend field names, not the proposed future rental contract. */
export interface ReferenceApi<T> {
  entity: StoreItemEntity;
  definition: RegisterDefinition;
  toInput(value: Record<string, unknown>): Partial<T>;
}
