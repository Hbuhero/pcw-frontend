import {DocumentNode} from 'graphql';
import {
  CURRENCY_DETAIL, CURRENCY_PAGE, CUSTOMER_DETAIL, CUSTOMER_PAGE, DEACTIVATE_CURRENCY, EQUIPMENT_DETAIL, EQUIPMENT_PAGE,
  OPERATOR_DETAIL, OPERATOR_PAGE, SAVE_CURRENCY, SAVE_CUSTOMER, SAVE_EQUIPMENT, SAVE_OPERATOR,
} from '../../store/entities/registers/registers.graphql';
import {DataColumn} from '../components/data-table/data-table.model';
import {SelectOption} from '../interfaces/data.interfaces';

export type RegisterKey = 'customers' | 'equipment' | 'operators' | 'currencies';
export interface RegisterField {
  key: string; label: string; required?: boolean; kind?: 'text' | 'email' | 'select' | 'textarea' | 'number';
  options?: SelectOption<string>[]; hint?: string; immutable?: boolean;
}
/**
 * The register's static GraphQL documents (store/entities/registers), so `make validate-fe` checks
 * them. `archiveBy: 'input'` archives by saving the record with `active: false`; `'uid'` calls a
 * dedicated archive mutation with the record's uid.
 */
export interface RegisterDocuments {
  page: DocumentNode; detail: DocumentNode; save: DocumentNode; archive: DocumentNode; archiveBy: 'input' | 'uid';
}
export interface RegisterDefinition {
  title: string; singular: string; intro: string; documents: RegisterDocuments; archiveVerb: string;
  viewPermission: string; managePermission: string; columns: DataColumn[]; fields: RegisterField[];
  inactiveFilter: 'includeInactive';
}

export const REGISTER_DEFINITIONS: Record<RegisterKey, RegisterDefinition> = {
  customers: {
    title: 'Customers', singular: 'customer', intro: 'A dependable record of the organisations and people hiring equipment.',
    documents: {page: CUSTOMER_PAGE, detail: CUSTOMER_DETAIL, save: SAVE_CUSTOMER, archive: SAVE_CUSTOMER, archiveBy: 'input'},
    archiveVerb: 'Archive',
    viewPermission: 'can_view_customers', managePermission: 'can_manage_customers', inactiveFilter: 'includeInactive',
    columns: [{key: 'name', label: 'Customer', sortable: true}, {key: 'tin', label: 'TIN'}, {key: 'phone', label: 'Phone'}, {key: 'email', label: 'Email'}],
    fields: [{key: 'name', label: 'Customer name', required: true}, {key: 'tin', label: 'TIN', hint: 'Taxpayer identification number: nine digits, e.g. 123-456-789. Shown on work reports and invoices.'},
      {key: 'phone', label: 'Phone'}, {key: 'email', label: 'Email', kind: 'email'},
      {key: 'address', label: 'Address', kind: 'textarea'}, {key: 'identificationReference', label: 'Reference'}],
  },
  equipment: {
    title: 'Equipment', singular: 'equipment', intro: 'Keep rates and readiness visible before equipment is assigned to work.',
    documents: {page: EQUIPMENT_PAGE, detail: EQUIPMENT_DETAIL, save: SAVE_EQUIPMENT, archive: SAVE_EQUIPMENT, archiveBy: 'input'},
    archiveVerb: 'Archive',
    viewPermission: 'can_view_equipments', managePermission: 'can_manage_equipments', inactiveFilter: 'includeInactive',
    columns: [{key: 'code', label: 'Code', sortable: true}, {key: 'name', label: 'Equipment'}, {key: 'dailyRate', label: 'Daily rate', align: 'right'}, {key: 'currency', label: 'Currency'}],
    fields: [{key: 'code', label: 'Equipment code', required: true}, {key: 'name', label: 'Equipment name', required: true},
      {key: 'dailyRate', label: 'Daily rate', required: true, hint: 'Exact amount, up to two decimal places.'},
      {key: 'currency', label: 'Currency', required: true}, {key: 'description', label: 'Description', kind: 'textarea'}],
  },
  operators: {
    title: 'Operators', singular: 'operator', intro: 'Independent operator contacts for equipment assignments.',
    documents: {page: OPERATOR_PAGE, detail: OPERATOR_DETAIL, save: SAVE_OPERATOR, archive: SAVE_OPERATOR, archiveBy: 'input'},
    archiveVerb: 'Deactivate',
    viewPermission: 'can_view_operators', managePermission: 'can_manage_operators', inactiveFilter: 'includeInactive',
    columns: [{key: 'name', label: 'Operator', sortable: true}, {key: 'phone', label: 'Phone'}],
    fields: [{key: 'name', label: 'Operator name', required: true}, {key: 'phone', label: 'Phone'}],
  },
  currencies: {
    title: 'Currencies', singular: 'currency', intro: 'Reference currencies used by rates, rentals, and cash accounts.',
    documents: {page: CURRENCY_PAGE, detail: CURRENCY_DETAIL, save: SAVE_CURRENCY, archive: DEACTIVATE_CURRENCY, archiveBy: 'uid'},
    archiveVerb: 'Deactivate',
    viewPermission: 'can_view_currencies', managePermission: 'can_manage_currencies', inactiveFilter: 'includeInactive',
    columns: [{key: 'code', label: 'Code', sortable: true}, {key: 'name', label: 'Currency'}, {key: 'symbol', label: 'Symbol'},
      {key: 'decimalPlaces', label: 'Decimals'}, {key: 'state', label: 'Status'}],
    fields: [{key: 'code', label: 'ISO code', required: true, hint: 'Three letters, for example TZS. Code and precision cannot change once referenced.'},
      {key: 'name', label: 'Currency name', required: true}, {key: 'symbol', label: 'Symbol', hint: 'Up to eight characters.'},
      {key: 'decimalPlaces', label: 'Decimal places', kind: 'number', required: true, hint: 'Use 0, 1 or 2 decimal places.'}],
  },
};

export function isRegisterKey(value: string): value is RegisterKey {
  return Object.prototype.hasOwnProperty.call(REGISTER_DEFINITIONS, value);
}
