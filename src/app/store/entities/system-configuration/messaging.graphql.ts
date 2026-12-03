import gql from 'graphql-tag';

export const EMAIL_CONFIG_FIELDS = `uid createdAt active name host port username useTls useSsl verifyTls fromEmail fromName isDefault hasPassword`;
export const EMAIL_CONFIGURATIONS = gql`query EmailConfigurations {
  getEmailConfigurations { status code message dataList { ${EMAIL_CONFIG_FIELDS} } }
}`;
export const CREATE_EMAIL_CONFIGURATION = gql`mutation CreateEmailConfiguration($input: EmailConfigurationInput!) {
  createEmailConfiguration(input: $input) { status code message data { ${EMAIL_CONFIG_FIELDS} } }
}`;
export const UPDATE_EMAIL_CONFIGURATION = gql`mutation UpdateEmailConfiguration($input: EmailConfigurationInput!) {
  updateEmailConfiguration(input: $input) { status code message data { ${EMAIL_CONFIG_FIELDS} } }
}`;
export const DELETE_EMAIL_CONFIGURATION = gql`mutation DeleteEmailConfiguration($uid: UUID!) {
  deleteEmailConfiguration(uid: $uid) { status code message }
}`;
export const TEST_EMAIL_CONFIGURATION = gql`mutation TestEmailConfiguration($uid: UUID!, $email: String!) {
  testEmailConfiguration(uid: $uid, email: $email) { status code message }
}`;

export const SMS_CONFIG_FIELDS = `uid createdAt active name provider apiUrl senderId systemId serviceCode username isDefault hasApiKey isReady envFallbacks missingSettings`;
export const SMS_CONFIGURATIONS = gql`query SmsConfigurations {
  getSmsConfigurations { status code message dataList { ${SMS_CONFIG_FIELDS} } }
}`;
export const SMS_PROVIDERS = gql`query SmsProviders {
  getSmsProviders { status code message dataList { key name requiredSettings } }
}`;
export const CREATE_SMS_CONFIGURATION = gql`mutation CreateSmsConfiguration($input: SmsConfigurationInput!) {
  createSmsConfiguration(input: $input) { status code message data { ${SMS_CONFIG_FIELDS} } }
}`;
export const UPDATE_SMS_CONFIGURATION = gql`mutation UpdateSmsConfiguration($input: SmsConfigurationInput!) {
  updateSmsConfiguration(input: $input) { status code message data { ${SMS_CONFIG_FIELDS} } }
}`;
export const DELETE_SMS_CONFIGURATION = gql`mutation DeleteSmsConfiguration($uid: UUID!) {
  deleteSmsConfiguration(uid: $uid) { status code message }
}`;
export const TEST_SMS_CONFIGURATION = gql`mutation TestSmsConfiguration($uid: UUID!, $phone: String!, $message: String) {
  testSmsConfiguration(uid: $uid, phone: $phone, message: $message) { status code message }
}`;

export const TEMPLATE_FIELDS = `uid createdAt name category categoryName channel subject body isActive`;
export const NOTIFICATION_TEMPLATES = gql`query NotificationTemplates {
  getNotificationTemplates { status code message dataList { ${TEMPLATE_FIELDS} } }
}`;
export const NOTIFICATION_CATEGORIES = gql`query NotificationCategories {
  getNotificationCategories { status code message dataList { code name description mandatory sensitive } }
}`;
export const CREATE_NOTIFICATION_TEMPLATE = gql`mutation CreateNotificationTemplate($input: NotificationTemplateInput!) {
  createNotificationTemplate(input: $input) { status code message data { ${TEMPLATE_FIELDS} } }
}`;
export const UPDATE_NOTIFICATION_TEMPLATE = gql`mutation UpdateNotificationTemplate($input: NotificationTemplateInput!) {
  updateNotificationTemplate(input: $input) { status code message data { ${TEMPLATE_FIELDS} } }
}`;
export const DELETE_NOTIFICATION_TEMPLATE = gql`mutation DeleteNotificationTemplate($uid: UUID!) {
  deleteNotificationTemplate(uid: $uid) { status code message }
}`;

/** Every message the system sent or tried to send (the outbox), for support and resending. */
export const SENT_NOTIFICATIONS_PAGE = gql`query SentNotificationsPage($searchDto: SearchDataDto!, $filtering: NotificationFilterInput) {
  getNotificationsPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message
    content { uid createdAt channel category categoryName status title subject message url emailTo phoneTo fullName attempts remarks sentTime isSent isRedacted receiverName }
    page { number totalElements numberOfPages }
  }
}`;
export const RESEND_NOTIFICATION = gql`mutation ResendNotification($uid: UUID!) {
  resendNotification(uid: $uid) { status code message }
}`;
