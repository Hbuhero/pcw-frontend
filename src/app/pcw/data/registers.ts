import {DataColumn} from '../../shared/ui/data/lists.components';
import {SelectOption} from '../../shared/ui/forms/forms.components';

export type RegisterKey = 'customers' | 'equipment' | 'operators' | 'currencies' | 'work-categories' | 'cash-accounts';
export interface RegisterField {
  key: string; label: string; required?: boolean; kind?: 'text' | 'email' | 'select' | 'textarea' | 'number';
  options?: SelectOption<string>[]; hint?: string; immutable?: boolean;
}
export interface RegisterDefinition {
  title: string; singular: string; intro: string; pageField: string; detailField: string; filterType: string;
  inputType: string; createField: string; updateField: string; archiveField: string; archiveVerb: string;
  viewPermission: string; managePermission: string; selection: string; columns: DataColumn[]; fields: RegisterField[];
  inactiveFilter: 'includeInactive' | 'includeInactive';
}

export const REGISTER_DEFINITIONS: Record<RegisterKey, RegisterDefinition> = {
  customers: {
    title: 'Customers', singular: 'customer', intro: 'A dependable record of the organisations and people hiring equipment.',
    pageField: 'getCustomerPageable', detailField: 'getCustomer', filterType: 'CustomerFilterInput', inputType: 'CustomerInput',
    createField: 'createUpdateCustomer', updateField: 'createUpdateCustomer', archiveField: 'createUpdateCustomer', archiveVerb: 'Archive',
    viewPermission: 'can_view_customers', managePermission: 'can_manage_customers', inactiveFilter: 'includeInactive',
    selection: 'uid name phone email address identificationReference tin active createdAt updatedAt createdByName updatedByName',
    columns: [{key: 'name', label: 'Customer', sortable: true}, {key: 'tin', label: 'TIN'}, {key: 'phone', label: 'Phone'}, {key: 'email', label: 'Email'}],
    fields: [{key: 'name', label: 'Customer name', required: true}, {key: 'tin', label: 'TIN', hint: 'Taxpayer identification number: nine digits, e.g. 123-456-789. Shown on work reports and invoices.'},
      {key: 'phone', label: 'Phone'}, {key: 'email', label: 'Email', kind: 'email'},
      {key: 'address', label: 'Address', kind: 'textarea'}, {key: 'identificationReference', label: 'Reference'}],
  },
  equipment: {
    title: 'Equipment', singular: 'equipment', intro: 'Keep rates and readiness visible before equipment is assigned to work.',
    pageField: 'getEquipmentPageable', detailField: 'getEquipment', filterType: 'EquipmentFilterInput', inputType: 'EquipmentInput',
    createField: 'createUpdateEquipment', updateField: 'createUpdateEquipment', archiveField: 'createUpdateEquipment', archiveVerb: 'Archive',
    viewPermission: 'can_view_equipments', managePermission: 'can_manage_equipments', inactiveFilter: 'includeInactive',
    selection: 'uid code name description dailyRate currency active createdAt updatedAt createdByName updatedByName',
    columns: [{key: 'code', label: 'Code', sortable: true}, {key: 'name', label: 'Equipment'}, {key: 'dailyRate', label: 'Daily rate', align: 'right'}, {key: 'currency', label: 'Currency'}],
    fields: [{key: 'code', label: 'Equipment code', required: true}, {key: 'name', label: 'Equipment name', required: true},
      {key: 'dailyRate', label: 'Daily rate', required: true, hint: 'Exact amount, up to two decimal places.'},
      {key: 'currency', label: 'Currency', required: true}, {key: 'description', label: 'Description', kind: 'textarea'}],
  },
  operators: {
    title: 'Operators', singular: 'operator', intro: 'Independent operator contacts for equipment assignments.',
    pageField: 'getOperatorPageable', detailField: 'getOperator', filterType: 'OperatorFilterInput', inputType: 'OperatorInput',
    createField: 'createUpdateOperator', updateField: 'createUpdateOperator', archiveField: 'createUpdateOperator', archiveVerb: 'Deactivate',
    viewPermission: 'can_view_operators', managePermission: 'can_manage_operators', inactiveFilter: 'includeInactive',
    selection: 'uid name phone active deactivatedAt createdAt updatedAt createdByName updatedByName',
    columns: [{key: 'name', label: 'Operator', sortable: true}, {key: 'phone', label: 'Phone'}],
    fields: [{key: 'name', label: 'Operator name', required: true}, {key: 'phone', label: 'Phone'}],
  },
  currencies: {
    title: 'Currencies', singular: 'currency', intro: 'Reference currencies used by rates, rentals, and cash accounts.',
    pageField: 'getCurrencyPageable', detailField: 'getCurrency', filterType: 'CurrencyFilterInput', inputType: 'CurrencyInput',
    createField: 'saveCurrency', updateField: 'saveCurrency', archiveField: 'deactivateCurrency', archiveVerb: 'Deactivate',
    viewPermission: 'can_view_currencies', managePermission: 'can_manage_currencies', inactiveFilter: 'includeInactive',
    selection: 'uid code name symbol decimalPlaces active createdAt updatedAt createdByName updatedByName',
    columns: [{key: 'code', label: 'Code', sortable: true}, {key: 'name', label: 'Currency'}, {key: 'symbol', label: 'Symbol'},
      {key: 'decimalPlaces', label: 'Decimals'}, {key: 'state', label: 'Status'}],
    fields: [{key: 'code', label: 'ISO code', required: true, hint: 'Three letters, for example TZS. Code and precision cannot change once referenced.'},
      {key: 'name', label: 'Currency name', required: true}, {key: 'symbol', label: 'Symbol', hint: 'Up to eight characters.'},
      {key: 'decimalPlaces', label: 'Decimal places', kind: 'number', required: true, hint: 'Use 0, 1 or 2 decimal places.'}],
  },
  'work-categories': {
    title: 'Work categories', singular: 'work category',
    intro: 'Reference ranges for planned work. Minimum minutes are inclusive; maximum minutes are exclusive. Ranges do not determine completion or charges.',
    pageField: 'getWorkCategoryPageable', detailField: 'getWorkCategory', filterType: 'WorkCategoryFilterInput', inputType: 'WorkCategoryInput',
    createField: 'saveWorkCategory', updateField: 'saveWorkCategory', archiveField: 'archiveWorkCategory', archiveVerb: 'Archive',
    viewPermission: 'can_view_work_categories', managePermission: 'can_manage_work_categories', inactiveFilter: 'includeInactive',
    selection: 'uid name minimumBaseMinutes maximumBaseMinutes active createdAt updatedAt',
    columns: [{key: 'name', label: 'Category', sortable: true}, {key: 'minimumBaseMinutes', label: 'Minimum minutes (inclusive)'},
      {key: 'maximumBaseMinutes', label: 'Maximum minutes (exclusive)'}, {key: 'state', label: 'Status'}],
    fields: [{key: 'name', label: 'Category name', required: true, hint: 'Up to 120 characters.'},
      {key: 'minimumBaseMinutes', label: 'Minimum base minutes', kind: 'number', hint: 'Optional. Leave blank for no lower bound.'},
      {key: 'maximumBaseMinutes', label: 'Maximum base minutes', kind: 'number', hint: 'Optional. Must exceed the minimum. Referenced ranges require a new category to change.'}],
  },
  'cash-accounts': {
    title: 'Cash accounts', singular: 'cash account', intro: 'Named accounts for future financial records; no payments are posted here.',
    pageField: 'cashAccountsPageable', detailField: 'cashAccount', filterType: 'CashAccountFilterInput', inputType: 'CashAccountInput',
    createField: 'createCashAccount', updateField: 'updateCashAccount', archiveField: 'deactivateCashAccount', archiveVerb: 'Deactivate',
    viewPermission: 'can_view_cash_accounts', managePermission: 'can_manage_cash_accounts', inactiveFilter: 'includeInactive',
    selection: 'uid name accountType currency isActive createdAt updatedAt createdByName updatedByName',
    columns: [{key: 'name', label: 'Account', sortable: true}, {key: 'accountType', label: 'Type'}, {key: 'currency', label: 'Currency'}],
    fields: [{key: 'name', label: 'Account name', required: true},
      {key: 'accountType', label: 'Account type', kind: 'select', required: true, options: [
        {value: 'BANK', label: 'Bank'}, {value: 'CASH', label: 'Cash'}, {value: 'MOBILE_MONEY', label: 'Mobile money'},
      ]}, {key: 'currency', label: 'Currency', required: true}],
  },
};

export function isRegisterKey(value: string): value is RegisterKey {
  return Object.prototype.hasOwnProperty.call(REGISTER_DEFINITIONS, value);
}
