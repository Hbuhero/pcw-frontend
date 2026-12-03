import gql from 'graphql-tag';

/** Reference registers (settings → registers). One selection per register, shared by every operation. */

export const CUSTOMER_FIELDS = `uid name phone email address identificationReference tin active createdAt updatedAt createdByName updatedByName`;
export const EQUIPMENT_FIELDS = `uid code name description dailyRate currency active createdAt updatedAt createdByName updatedByName`;
export const OPERATOR_FIELDS = `uid name phone active deactivatedAt createdAt updatedAt createdByName updatedByName`;
export const CURRENCY_FIELDS = `uid code name symbol decimalPlaces active createdAt updatedAt createdByName updatedByName`;

export const CUSTOMER_PAGE = gql`query CustomerPage($searchDto:SearchDataDto!,$filtering:CustomerFilterInput) {
  getCustomerPageable(searchDto:$searchDto,filters:$filtering) { status code message content { ${CUSTOMER_FIELDS} } page { number totalElements numberOfPages } }
}`;
export const CUSTOMER_DETAIL = gql`query CustomerDetail($uid:UUID!) {
  getCustomer(uid:$uid) { status code message data { ${CUSTOMER_FIELDS} } }
}`;
export const SAVE_CUSTOMER = gql`mutation SaveCustomer($input:CustomerInput!) {
  createUpdateCustomer(input:$input) { status code message data { ${CUSTOMER_FIELDS} } }
}`;

export const EQUIPMENT_PAGE = gql`query EquipmentPage($searchDto:SearchDataDto!,$filtering:EquipmentFilterInput) {
  getEquipmentPageable(searchDto:$searchDto,filters:$filtering) { status code message content { ${EQUIPMENT_FIELDS} } page { number totalElements numberOfPages } }
}`;
export const EQUIPMENT_DETAIL = gql`query EquipmentDetail($uid:UUID!) {
  getEquipment(uid:$uid) { status code message data { ${EQUIPMENT_FIELDS} } }
}`;
export const SAVE_EQUIPMENT = gql`mutation SaveEquipment($input:EquipmentInput!) {
  createUpdateEquipment(input:$input) { status code message data { ${EQUIPMENT_FIELDS} } }
}`;

export const OPERATOR_PAGE = gql`query OperatorPage($searchDto:SearchDataDto!,$filtering:OperatorFilterInput) {
  getOperatorPageable(searchDto:$searchDto,filters:$filtering) { status code message content { ${OPERATOR_FIELDS} } page { number totalElements numberOfPages } }
}`;
export const OPERATOR_DETAIL = gql`query OperatorDetail($uid:UUID!) {
  getOperator(uid:$uid) { status code message data { ${OPERATOR_FIELDS} } }
}`;
export const SAVE_OPERATOR = gql`mutation SaveOperator($input:OperatorInput!) {
  createUpdateOperator(input:$input) { status code message data { ${OPERATOR_FIELDS} } }
}`;

export const CURRENCY_PAGE = gql`query CurrencyPage($searchDto:SearchDataDto!,$filtering:CurrencyFilterInput) {
  getCurrencyPageable(searchDto:$searchDto,filters:$filtering) { status code message content { ${CURRENCY_FIELDS} } page { number totalElements numberOfPages } }
}`;
export const CURRENCY_DETAIL = gql`query CurrencyDetail($uid:UUID!) {
  getCurrency(uid:$uid) { status code message data { ${CURRENCY_FIELDS} } }
}`;
export const SAVE_CURRENCY = gql`mutation SaveCurrency($input:CurrencyInput!) {
  saveCurrency(input:$input) { status code message data { ${CURRENCY_FIELDS} } }
}`;
export const DEACTIVATE_CURRENCY = gql`mutation DeactivateCurrency($uid:UUID!) {
  deactivateCurrency(uid:$uid) { status code message data { ${CURRENCY_FIELDS} } }
}`;

/** Lightweight pickers used by rental and work-log forms. */
export const CUSTOMER_CHOICES = gql`query CustomerChoices($searchDto:SearchDataDto!,$filtering:CustomerFilterInput) {
  getCustomerPageable(searchDto:$searchDto,filters:$filtering) { status code message content { uid name phone email } page { number totalElements } }
}`;
export const EQUIPMENT_CHOICE_FIELDS = `uid code name dailyRate currency active`;
export const EQUIPMENT_CHOICE_PAGE = gql`query EquipmentChoicePage($searchDto:SearchDataDto!,$filtering:EquipmentFilterInput) {
  getEquipmentPageable(searchDto:$searchDto,filters:$filtering) { status code message content { ${EQUIPMENT_CHOICE_FIELDS} } page { number totalElements } }
}`;
export const EQUIPMENT_CHOICE = gql`query EquipmentChoice($uid:UUID!) {
  getEquipment(uid:$uid) { status code message data { ${EQUIPMENT_CHOICE_FIELDS} } }
}`;
export const CURRENCY_CHOICES = gql`query CurrencyChoices($searchDto:SearchDataDto!,$filtering:CurrencyFilterInput) {
  getCurrencyPageable(searchDto:$searchDto,filters:$filtering) { status code message content { uid code name } page { number totalElements } }
}`;
export const OPERATOR_CHOICES = gql`query OperatorChoices($searchDto:SearchDataDto!,$filtering:OperatorFilterInput) {
  getOperatorPageable(searchDto:$searchDto,filters:$filtering) { status code message content { uid name } page { number totalElements } }
}`;
export const QUICK_CUSTOMER = gql`mutation QuickCustomer($input:CustomerInput!) {
  createUpdateCustomer(input:$input) { status code message data { uid name phone email } }
}`;
