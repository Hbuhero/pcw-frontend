import gql from 'graphql-tag';
import {basePageableGraphqlField, responseField} from "../../../base.graphql";


export const designationFields = `
id
uuid
shortForm
descriptions
createdAt
`

export const roleFields = `
id
uniqueId
roleName
roleDescription
roleCreateddate
permissions {
  id
  uniqueId
  permissionName
  permissionCode
  permissionCreateddate
}
`

export const systemUserFields = `
id
uuid
firstName
middleName
lastName
email
phoneNumber
profileType
profileDesignation {
  ${designationFields}
}
profileRole {
  ${roleFields}
}
profileIsActive
profileIsHandover
profileCreatedDate
`;


export const GET_SYSTEM_USERS = gql`
query GetAllUsers($filtering: ProfileFilteringInputObject) {
  getAllUsers(filtering: $filtering) {
    response {
      ${responseField}
    }
    page {
      ${basePageableGraphqlField}
    }
    data {
      ${systemUserFields}
    }
  }
}
`
