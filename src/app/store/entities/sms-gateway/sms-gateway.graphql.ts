import gql from 'graphql-tag';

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
