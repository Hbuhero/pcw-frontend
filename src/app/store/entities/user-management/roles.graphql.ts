import gql from 'graphql-tag';

export const ROLE_ROW_FIELDS = `uid name description isSystem active permissionCount userCount createdAt`;

export const ROLES_PAGE = gql`query RolesComponent($searchDto: SearchDataDto!, $filtering: RoleFilterInput) {
  getAllRolesPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { ${ROLE_ROW_FIELDS} } page { number totalElements numberOfPages }
  }
}`;
/** Every role, for pickers (invite user, assign roles). */
export const ROLE_CHOICES = gql`query RoleChoices($searchDto: SearchDataDto!, $filtering: RoleFilterInput) {
  getAllRolesPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { uid name description isSystem } page { number totalElements }
  }
}`;
export const ROLE_DETAIL = gql`query RoleDetail($uid: UUID!) {
  getRole(uid: $uid) { status code message data { ${ROLE_ROW_FIELDS} permissions { uid code } } }
}`;
export const PERMISSION_GROUPS = gql`query PermissionGroups {
  getAllPermissionGroups { status code message dataList { uid name description permissions { uid code name description accessLevel } } }
}`;
export const CREATE_ROLE = gql`mutation CreateRole($input: RoleInput!) {
  createRole(input: $input) { status code message data { ${ROLE_ROW_FIELDS} } }
}`;
export const UPDATE_ROLE = gql`mutation UpdateRole($input: RoleInput!) {
  updateRole(input: $input) { status code message data { ${ROLE_ROW_FIELDS} } }
}`;
export const ASSIGN_PERMISSIONS_TO_ROLE = gql`mutation AssignPermissionsToRole($input: RoleInput!) {
  assignPermissionsToRole(input: $input) { status code message data { ${ROLE_ROW_FIELDS} } }
}`;
export const DELETE_ROLE = gql`mutation DeleteRole($uid: UUID!) {
  deleteRole(uid: $uid) { status code message }
}`;
