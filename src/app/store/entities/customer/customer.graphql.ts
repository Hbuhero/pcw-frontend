import gql from 'graphql-tag';

export const CUSTOMER_FIELDS = `uid name phone email address identificationReference tin active createdAt updatedAt createdByName updatedByName`;

export const CUSTOMER_PAGE = gql`query CustomerPage($searchDto:SearchDataDto!,$filtering:CustomerFilterInput) {
  getCustomerPageable(searchDto:$searchDto,filters:$filtering) { status code message content { ${CUSTOMER_FIELDS} } page { number currentPageNumber itemsPerPage totalElements numberOfPages } }
}`;

export const CUSTOMER_DETAIL = gql`query CustomerDetail($uid:UUID!) {
  getCustomer(uid:$uid) { status code message data { ${CUSTOMER_FIELDS} } }
}`;

export const SAVE_CUSTOMER = gql`mutation SaveCustomer($input:CustomerInput!) {
  createUpdateCustomer(input:$input) { status code message data { ${CUSTOMER_FIELDS} } }
}`;
