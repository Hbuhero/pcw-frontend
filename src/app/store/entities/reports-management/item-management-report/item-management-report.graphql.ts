import {gql} from "graphql-tag";
import {basePageableGraphqlField, responseField} from "../../../base.graphql";

export const GET_ITEM_MANAGEMENT_REPORT = gql`
  query GetItemManagementReport($filtering: ItemReportFilter) {
    getItemManagementReport(filtering: $filtering) {
      response {
        ${responseField}
      }
      page {
        ${basePageableGraphqlField}
      }
      data {
        id
        itemCode
        itemBrand
        itemGenericName
        itemDescription
        unitOfMeasure
        itemCategory
        itemDosage
        itemStrength
      }
    }
  }`
