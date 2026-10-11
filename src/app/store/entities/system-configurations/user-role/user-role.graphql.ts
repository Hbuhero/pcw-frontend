import {gql} from "graphql-tag";
import {basePageableGraphqlField, responseField} from "../../../base.graphql";
import { userFields } from "../../user-management/system-user/user.graphql";


export const permissionFields = `
  id
  uuid
  isActive
  createdAt
  code
  service
  resource
  action
  description
`

export const userRoleFields = `
  id
  uuid
  isActive
  createdAt
  code
  name
  description
  isSystem
  permissions {
    ${permissionFields}
  }
`





export const CREATE_USER_ROLES_MUTATION = gql`
mutation CreateRole($input: RoleInputObject!) {
  createRole(input: $input) {
    response {
      ${responseField}
    }
    data {
      ${userRoleFields}
    }
  }
}
`

export const UPDATE_USER_ROLES_MUTATION = gql`
mutation UpdateRole($input: RoleInputObject!) {
  updateRole(input: $input) {
    response {
      ${responseField}
    }
    data {
      ${userRoleFields}
    }
  }
}
`

export const ASSIGN_REMOVE_USER_ROLES_MUTATION = gql`
mutation UpdateRolePermissions($input: PermissionAssignRemoveInput!) {
  updateRolePermissions(input: $input) {
    response {
      ${responseField}
    }
  }
}
`

export const GET_ALL_SYSTEM_USER_ROLES = gql`
query GetRoles($filtering: RoleFilteringInput!) {
  getRoles(filtering: $filtering) {
    response {
      ${responseField}
    }
    page {
      ${basePageableGraphqlField}
    }
    data {
      ${userRoleFields}
    }
  }
}
`

export const ASSIGN_ROLE_TO_USER_MUTATION = gql`
mutation AssignRoleToUser($input: AssignUserRoleInput!) {
  assignRoleToUser(input: $input) {
    response {
      ${responseField}
    }
    data {
      ${userFields}
    }
  }
}
`



export const DELETE_USER_ROLES_MUTATION = gql`
mutation DeleteRole($uuid: String!) {
  deleteRole(uuid: $uuid) {
    response {
      ${responseField}
    }
  }
}
`

export interface GroupedPermission {
  serviceName: string;
  permissions: {
    id?: string;
    uuid?: string;
    isActive?: boolean;
    createdAt?: string;
    code?: string;
    service?: string;
    resource?: string;
    action?: string;
    description?: string;
  }[];
}

export const groupedPermissionsFields = `
serviceName
permissions {
  ${permissionFields}
}
`

export const GET_ALL_SYSTEM_PERMISSIONS = gql`
query GetAllServiceGroupedPermissions($filtering: ServicePermissionFilteringInput!) {
  getAllServiceGroupedPermissions(filtering: $filtering) {
    response {
      ${responseField}
    }
    data {
      ${groupedPermissionsFields}
    }
  }
}
`

