import {gql} from "graphql-tag";
import {responseField} from "../../../base.graphql";

export const GET_USER_MANAGEMENT_DASHBOARD = gql`
  query GetUserManagementDashboard {
    getUserManagementDashboard {
      response{
        ${responseField}
      }
      data {
        userManagement {
          totalUsers
          totalManufacturers
          totalMemberstateUsers
          totalActiveUsers
          totalInactiveUsers
        }
        userTypeRegistrationPerYearDistribution {
          year
          userTypeDistribution {
            userType
            count
          }
        }
        loginFrequency {
          year
          count
        }
      }
    }
  }`
