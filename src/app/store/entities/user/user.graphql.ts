import gql from 'graphql-tag';

export const USER_ROW_FIELDS = `uid email firstName middleName lastName fullName phone accountType authProvider accountStatus isActive
  mfaEnabled invitationPending deleted lastLogin dateJoined roles { uid name }`;
export const USER_DETAIL_FIELDS = `${USER_ROW_FIELDS} gender dateOfBirth photo isVerified mustChangePassword passwordChangedAt invitedAt
  updatedAt mfaRecoveryCodesRemaining pendingConsents hasPassword`;

export const USERS_PAGE = gql`query UsersComponent($searchDto: SearchDataDto!, $filtering: UserFilterInput) {
  getAllUsersPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { ${USER_ROW_FIELDS} } page { number totalElements numberOfPages }
  }
}`;
export const USER_DETAIL = gql`query UserDetail($uid: UUID!) {
  getUser(uid: $uid) { status code message data { ${USER_DETAIL_FIELDS} } }
}`;
export const USER_CONSENTS = gql`query UserConsents($userUid: UUID!) {
  getUserConsents(userUid: $userUid) { status code message dataList { uid document version acceptedAt ipAddress } }
}`;
export const USER_LOGINS = gql`query UserLogins($searchDto: SearchDataDto!, $filtering: LoginHistoryFilterInput) {
  getLoginHistoryPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { id loggedInAt ipAddress browser os device provider isNewDevice label } page { number totalElements numberOfPages }
  }
}`;
export const EXPORT_USERS = gql`query ExportUsers($format: TableExportFormatChoices!, $filtering: UserFilterInput) {
  exportUsers(format: $format, filtering: $filtering) { status code message data { fileName mimeType contentBase64 } }
}`;

export const CREATE_USER = gql`mutation CreateUser($input: CreateUserInput!) {
  createUser(input: $input) { status code message data { ${USER_ROW_FIELDS} } }
}`;
export const UPDATE_USER = gql`mutation UpdateUser($input: UpdateUserInput!) {
  updateUser(input: $input) { status code message data { ${USER_DETAIL_FIELDS} } }
}`;
export const ASSIGN_ROLES_TO_USER = gql`mutation AssignRolesToUser($input: AssignRolesInput!) {
  assignRolesToUser(input: $input) { status code message data { uid roles { uid name } } }
}`;
export const SET_USER_ACCOUNT_STATUS = gql`mutation SetUserAccountStatus($uid: UUID!, $status: AccountStatusChoices!) {
  setUserAccountStatus(uid: $uid, status: $status) { status code message }
}`;

/** One-argument user actions: each takes the user's uid and answers with a message. */
export const RESEND_USER_INVITATION = gql`mutation ResendUserInvitation($uid: UUID!) { resendUserInvitation(uid: $uid) { status code message } }`;
export const CANCEL_USER_INVITATION = gql`mutation CancelUserInvitation($uid: UUID!) { cancelUserInvitation(uid: $uid) { status code message } }`;
export const ACTIVATE_USER = gql`mutation ActivateUser($uid: UUID!) { activateUser(uid: $uid) { status code message } }`;
export const DEACTIVATE_USER = gql`mutation DeactivateUser($uid: UUID!) { deactivateUser(uid: $uid) { status code message } }`;
export const DELETE_USER = gql`mutation DeleteUser($uid: UUID!) { deleteUser(uid: $uid) { status code message } }`;
export const RESTORE_USER = gql`mutation RestoreUser($uid: UUID!) { restoreUser(uid: $uid) { status code message } }`;
export const SEND_USER_PASSWORD_RESET = gql`mutation SendUserPasswordReset($uid: UUID!) { sendUserPasswordReset(uid: $uid) { status code message } }`;
export const REQUIRE_USER_PASSWORD_CHANGE = gql`mutation RequireUserPasswordChange($uid: UUID!) { requireUserPasswordChange(uid: $uid) { status code message } }`;
export const RESET_USER_MFA = gql`mutation ResetUserMfa($uid: UUID!) { resetUserMfa(uid: $uid) { status code message } }`;
export const REVOKE_USER_SESSIONS = gql`mutation RevokeUserSessions($uid: UUID!) { revokeUserSessions(uid: $uid) { status code message } }`;

export const LDAP_CONFIG_CHOICES = gql`query LdapConfigChoices($filtering: LdapConfigFilterInput) {
  getLdapConfigs(filtering: $filtering) { status code message dataList { uid name isActive } }
}`;
export const PULL_LDAP_USERS = gql`mutation PullLdapUsers($configUid: UUID!) {
  pullLdapUsers(configUid: $configUid) { status code message }
}`;
