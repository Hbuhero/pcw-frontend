import {SearchFieldsDtoInput, SearchOperationType} from '../../../shared/interfaces/global-interfaces';

export interface Customer {
  id?: string;
  uid?: string;
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  identificationReference?: string;
  tin?: string;
  active?: boolean;
  createdAt?: string;
  updatedAt?: string;
  createdByName?: string;
  updatedByName?: string;
}

export interface CustomerInput {
  uid?: string;
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  identificationReference?: string;
  tin?: string;
  active?: boolean;
}

/** Keys of the backend `CustomerFilterInput` (getCustomerPageable). */
export interface CustomerFilterInput {
  uid?: string;
  search?: string;
  includeInactive?: boolean;
}

export const CustomerSearch: SearchFieldsDtoInput[] = [
  {fieldName: 'name', searchType: SearchOperationType.Like},
  {fieldName: 'phone', searchType: SearchOperationType.Like},
  {fieldName: 'email', searchType: SearchOperationType.Like},
  {fieldName: 'tin', searchType: SearchOperationType.Like},
];

export const CustomerMapFunc = (data: Customer) => ({
  ...data,
  id: data?.id ?? data?.uid,
  modPhone: data?.phone || '—',
  modEmail: data?.email || '—',
  modStatus: data?.active === false ? 'Inactive' : 'Active',
});

/** The CustomerInput for a customer, with the given changes (e.g. `{active: false}` to archive). */
export function toCustomerInput(customer: Customer, changes: CustomerInput = {}): CustomerInput {
  const trim = (text?: string) => text?.trim() ?? '';
  return {
    uid: customer?.uid,
    name: trim(customer?.name),
    phone: trim(customer?.phone),
    email: trim(customer?.email),
    address: trim(customer?.address),
    identificationReference: trim(customer?.identificationReference),
    tin: trim(customer?.tin),
    ...changes,
  };
}
