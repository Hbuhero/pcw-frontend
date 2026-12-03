import {REGISTER_DEFINITIONS} from '../../../shared/domain/registers';
import {ReferenceApi} from '../../../shared/components/reference/reference-api.model';
import {StoreItemEntity} from '../store-item/store-item.model';
import {CustomerInput} from './customer.model';

/** How the register form serialises into the backend input. */
export const CUSTOMER_API: ReferenceApi<CustomerInput> = {
  entity: StoreItemEntity.customer,
  definition: REGISTER_DEFINITIONS.customers,
  toInput: value => ({
    name: String(value['name'] ?? '').trim(), phone: String(value['phone'] ?? '').trim(),
    email: String(value['email'] ?? '').trim(), address: String(value['address'] ?? '').trim(),
    identificationReference: String(value['identificationReference'] ?? '').trim(),
    tin: String(value['tin'] ?? '').trim(),
  }),
};
