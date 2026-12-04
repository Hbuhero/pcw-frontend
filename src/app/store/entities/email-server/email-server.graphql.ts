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
