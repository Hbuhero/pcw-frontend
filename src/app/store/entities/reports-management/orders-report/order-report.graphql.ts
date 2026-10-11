import {gql} from "graphql-tag";
import {basePageableGraphqlField, responseField} from "../../../base.graphql";

export const GET_POOLED_ORDERS_REPORTS_QUERY = gql`
  query GetPooledOrderReport($filtering: PooledOrderFilter) {
    getPooledOrderReport(filtering: $filtering) {
      response {
        ${responseField}
      }
      page {
        ${basePageableGraphqlField}
      }
      data {
        id
        orderNumber
        frameworkNumber
        item
        itemCategory
        quantity
        incoterm
        price
      }
    }
  }`
