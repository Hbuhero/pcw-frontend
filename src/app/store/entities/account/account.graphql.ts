import gql from 'graphql-tag';
import {basePageableGraphqlField} from '../../base.graphql';

/** The signed-in person's own profile, as `meQuery` and `updateMyProfile` return it. */
export const PROFILE_FIELDS = `uid email firstName middleName lastName fullName phone gender dateOfBirth photo hasPassword`;

export const ME = gql`query PcwMe {
  meQuery { status message data {
    authorities roles { name }
    attributes { ${PROFILE_FIELDS} }
  } }
}`;
export const CHANGE_PASSWORD = gql`mutation PcwChangeMyPassword($input: ChangePasswordInput!) {
  changeMyPassword(input: $input) { status code message }
}`;

export const UPDATE_PROFILE = gql`mutation PcwUpdateMyProfile($input: UpdateProfileInput!) {
  updateMyProfile(input: $input) { status code message data { ${PROFILE_FIELDS} } }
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
  getMyNotificationPreferences { status code message dataList { category name description channel enabled } }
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
