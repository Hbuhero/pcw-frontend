import {gql} from "graphql-tag";
import {basePageableGraphqlField, responseField} from "../../../base.graphql";

export const GET_SUPPLY_PLAN_REPORTS_QUERY = gql`
  query GetSupplyPlanReport($filtering: SupplyPlanReportFilter) {
    getSupplyPlanReport(filtering: $filtering) {
      response {
        ${responseField}
      }
      page {
        ${basePageableGraphqlField}
      }
      data {
        id
        planNumber
        planTitle
        planDuration
        startDate
        endDate
      }
    }
  }`
