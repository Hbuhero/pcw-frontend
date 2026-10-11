import {gql} from "graphql-tag";
import {basePageableGraphqlField, responseField} from "../../../base.graphql";

export const manufacturersReportFields = `
id
        name
        email
        phoneNumber
        location`

export const GET_MANUFACTURERS_REPORT = gql`
  query GetManufacturerReport($filtering: ManufacturerReportFilter) {
    getManufacturerReport(filtering: $filtering) {
      response {
        ${responseField}
      }
      page {
        ${basePageableGraphqlField}
      }
      data {
        ${manufacturersReportFields}
      }
    }
  }`
