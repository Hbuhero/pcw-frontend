import {SearchFieldsDtoInput, SearchOperationType} from '../../../shared/interfaces/global-interfaces';
import {BaseEntityResponse} from '../../base.entity';

export interface Customer extends BaseEntityResponse {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  tin?: string;
  vrn?: string;
  representativeName?: string;
  representativePhone?: string;
}

export interface CustomerInput {
  uid?: string;
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  tin?: string;
  vrn?: string;
  representativeName?: string;
  representativePhone?: string;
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
  {fieldName: 'vrn', searchType: SearchOperationType.Like},
  {fieldName: 'representativeName', searchType: SearchOperationType.Like},
];

export const CustomerMapFunc = (data: Customer) => ({
  ...data,
  id: data?.id ?? data?.uid,
  modPhone: data?.phone || '—',
  modEmail: data?.email || '—',
  modRepresentative: data?.representativeName || '—',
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
    tin: trim(customer?.tin),
    vrn: trim(customer?.vrn),
    representativeName: trim(customer?.representativeName),
    representativePhone: trim(customer?.representativePhone),
    ...changes,
  };
}
