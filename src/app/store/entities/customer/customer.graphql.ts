import gql from 'graphql-tag';
import {basePageableGraphqlField, responseField} from '../../base.graphql';

export const CUSTOMER_FIELDS = `uid name phone email address tin vrn representativeName representativePhone active createdAt updatedAt createdByName updatedByName`;

export const CUSTOMER_PAGE = gql`query CustomerPage($searchDto:SearchDataDto!,$filtering:CustomerFilterInput) {
  getCustomerPageable(searchDto:$searchDto,filters:$filtering) { ${responseField} content { ${CUSTOMER_FIELDS} } page { ${basePageableGraphqlField} } }
}`;

export const CUSTOMER_DETAIL = gql`query CustomerDetail($uid:UUID!) {
  getCustomer(uid:$uid) { ${responseField} data { ${CUSTOMER_FIELDS} } }
}`;

export const SAVE_CUSTOMER = gql`mutation SaveCustomer($input:CustomerInput!) {
  createUpdateCustomer(input:$input) { ${responseField} data { ${CUSTOMER_FIELDS} } }
}`;

/** Picker for rental and work-log forms. */
export const CUSTOMER_CHOICES = gql`query CustomerChoices($searchDto:SearchDataDto!,$filtering:CustomerFilterInput) {
  getCustomerPageable(searchDto:$searchDto,filters:$filtering) { status code message content { uid name phone email } page { number numberOfPages totalElements } }
}`;

export const QUICK_CUSTOMER = gql`mutation QuickCustomer($input:CustomerInput!) {
  createUpdateCustomer(input:$input) { status code message data { uid name phone email } }
}`;
