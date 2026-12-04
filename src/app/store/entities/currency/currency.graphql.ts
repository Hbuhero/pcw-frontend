import gql from 'graphql-tag';
import {basePageableGraphqlField, responseField} from '../../base.graphql';

export const CURRENCY_FIELDS = `uid code name symbol decimalPlaces active createdAt updatedAt createdByName updatedByName`;

export const CURRENCY_PAGE = gql`query CurrencyPage($searchDto:SearchDataDto!,$filtering:CurrencyFilterInput) {
  getCurrencyPageable(searchDto:$searchDto,filters:$filtering) { ${responseField} content { ${CURRENCY_FIELDS} } page { ${basePageableGraphqlField} } }
}`;

export const CURRENCY_DETAIL = gql`query CurrencyDetail($uid:UUID!) {
  getCurrency(uid:$uid) { ${responseField} data { ${CURRENCY_FIELDS} } }
}`;

export const SAVE_CURRENCY = gql`mutation SaveCurrency($input:CurrencyInput!) {
  saveCurrency(input:$input) { ${responseField} data { ${CURRENCY_FIELDS} } }
}`;

export const DEACTIVATE_CURRENCY = gql`mutation DeactivateCurrency($uid:UUID!) {
  deactivateCurrency(uid:$uid) { ${responseField} data { ${CURRENCY_FIELDS} } }
}`;

/** Picker for rental forms. */
export const CURRENCY_CHOICES = gql`query CurrencyChoices($searchDto:SearchDataDto!,$filtering:CurrencyFilterInput) {
  getCurrencyPageable(searchDto:$searchDto,filters:$filtering) { status code message content { uid code name } page { number totalElements } }
}`;
