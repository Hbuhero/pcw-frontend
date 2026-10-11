import {gql} from "graphql-tag";
import {basePageableGraphqlField, responseField} from "../../../base.graphql";

export const GET_FRAMEWORK_REPORTS_QUERY = gql`
  query GetFrameworkReport($filtering: FrameworkReportFilter) {
    getFrameworkReport(filtering: $filtering) {
      response {
        ${responseField}
      }
      page {
        ${basePageableGraphqlField}
      }
      data {
        id
        frameworkNumber
        manufacturerWithFramework
        itemName
        itemBrand
        frameworkIsActive
      }
    }
  }`
