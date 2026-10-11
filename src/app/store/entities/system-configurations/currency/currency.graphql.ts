import {gql} from "apollo-angular";
import {basePageableGraphqlField, responseField} from "../../../base.graphql";

export const currencyFields = `
id
uniqueId
createdAt
isDefault
currencyCode
currencyName
`

export const CREATE_CURRENCY_MUTATION = gql`
  mutation CreateCurrencyMutation($input: CurrencyInputObject!) {
    createCurrencyMutation(input: $input) {
      response {
        ${responseField}
      }
      data {
        ${currencyFields}
      }
    }
  }
`;

export const UPDATE_CURRENCY_MUTATION = gql`
  mutation UpdateCurrencyMutation($input: CurrencyInputObject!) {
    updateCurrencyMutation(input: $input) {
      response {
        ${responseField}
      }
      data {
        ${currencyFields}
      }
    }
  }
`;

export const GET_ALL_CURRENCY = gql`
  query GetAllCurrency($filtering: CurrencyFilteringInput) {
    getAllCurrency(filtering: $filtering) {
      response {
        ${responseField}
      }
      data {
        ${currencyFields}
      }
          page {
               ${basePageableGraphqlField}
              }
    }
  }
`;

export const DELETE_CURRENCY_MUTATION = gql`
  mutation DeleteCurrencyMutation($uniqueId: String) {
    deleteCurrencyMutation(uniqueId: $uniqueId) {
      response {
        ${responseField}
      }
    }
  }
`;

