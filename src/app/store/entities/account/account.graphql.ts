import gql from 'graphql-tag';
import {basePageableGraphqlField} from '../../base.graphql';

/** The signed-in person's own profile, as `meQuery` and `updateMyProfile` return it. */
export const PROFILE_FIELDS = `uid email firstName middleName lastName fullName phone gender dateOfBirth photo hasPassword`;

/** What the session may do and still has to do: gates (8015/8016), consents and two-factor state. */
export const SESSION_FIELDS = `restrictionCode mfaEnrolmentRequired passwordChangeRequired`;
export const SECURITY_FIELDS = `mfaEnabled mfaRecoveryCodesRemaining pendingEmail pendingConsents lastLogin`;

export const ME = gql`query PcwMe {
  meQuery { status message data {
    authorities roles { name } ${SESSION_FIELDS}
    attributes { ${PROFILE_FIELDS} ${SECURITY_FIELDS} }
  } }
}`;
export const CHANGE_PASSWORD = gql`mutation PcwChangeMyPassword($input: ChangePasswordInput!) {
  changeMyPassword(input: $input) { status code message }
}`;

export const UPDATE_PROFILE = gql`mutation PcwUpdateMyProfile($input: UpdateProfileInput!) {
  updateMyProfile(input: $input) { status code message data { ${PROFILE_FIELDS} } }
}`;

// Security: sessions and two-factor.
export const MY_SESSIONS = gql`query MySessions {
  getMySessions { status code message dataList { id created expires ipAddress browser os device provider label isCurrent } }
}`;
export const REVOKE_MY_SESSION = gql`mutation RevokeMySession($sessionId: String!) {
  revokeMySession(sessionId: $sessionId) { status code message }
}`;
export const REVOKE_ALL_MY_SESSIONS = gql`mutation RevokeAllMySessions($includeCurrent: Boolean) {
  revokeAllMySessions(includeCurrent: $includeCurrent) { status code message }
}`;
export const BEGIN_MFA_ENROLLMENT = gql`mutation BeginMfaEnrollment {
  beginMfaEnrollment { status code message data { secret otpauthUri } }
}`;
export const CONFIRM_MFA_ENROLLMENT = gql`mutation ConfirmMfaEnrollment($otp: String!) {
  confirmMfaEnrollment(otp: $otp) { status code message data { recoveryCodes } }
}`;
export const REGENERATE_MFA_RECOVERY_CODES = gql`mutation RegenerateMfaRecoveryCodes($otp: String!) {
  regenerateMfaRecoveryCodes(otp: $otp) { status code message data { recoveryCodes } }
}`;
export const DISABLE_MFA = gql`mutation DisableMfa($otp: String!) {
  disableMfa(otp: $otp) { status code message }
}`;

// Email change, consents, personal data.
export const REQUEST_EMAIL_CHANGE = gql`mutation RequestEmailChange($newEmail: String!) {
  requestEmailChange(newEmail: $newEmail) { status code message }
}`;
export const CONFIRM_EMAIL_CHANGE = gql`mutation ConfirmEmailChange($otp: String!) {
  confirmEmailChange(otp: $otp) { status code message }
}`;
export const ACCEPT_CONSENTS = gql`mutation AcceptConsents {
  acceptConsents { status code message }
}`;
export const EXPORT_MY_DATA = gql`query ExportMyData {
  exportMyData { status code message data { data sections } }
}`;

// Activity.
export const MY_LOGIN_HISTORY = gql`query MyLoginHistory($searchDto: SearchDataDto!, $filtering: LoginHistoryFilterInput) {
  getMyLoginHistoryPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { id loggedInAt ipAddress browser os device provider isNewDevice label } page { ${basePageableGraphqlField} }
  }
}`;
export const MY_SECURITY_EVENTS = gql`query MySecurityEvents($searchDto: SearchDataDto!, $filtering: AuthenticationEventFilterInput) {
  getMySecurityEventsPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { uid eventType status ipAddress errorMessage createdAt } page { ${basePageableGraphqlField} }
  }
}`;
export const MY_ACTIVITY = gql`query MyActivity($searchDto: SearchDataDto!, $filtering: AuditLogFilterInput) {
  getMyActivityPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { uid action entity modelName objectRepr objectUid createdAt ipAddress } page { ${basePageableGraphqlField} }
  }
}`;

// Notification preferences.
export const MY_NOTIFICATION_PREFERENCES = gql`query MyNotificationPreferences {
  getMyNotificationPreferences { status code message dataList { category name description channel mandatory enabled } }
}`;
export const SET_MY_NOTIFICATION_PREFERENCE = gql`mutation SetMyNotificationPreference($input: NotificationPreferenceInput!) {
  setMyNotificationPreference(input: $input) { status code message }
}`;

// Signed-out flows.
export const REQUEST_PASSWORD_RESET = gql`mutation RequestPasswordReset($email: String!) {
  requestPasswordReset(email: $email) { status code message }
}`;
export const SET_PASSWORD = gql`mutation SetPassword($input: SetPasswordInput!) {
  setPassword(input: $input) { status code message }
}`;
export const SIGN_IN_PROVIDERS = gql`query SignInProviders {
  getSignInProviders { status code message dataList { key label } }
}`;
