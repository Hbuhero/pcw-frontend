import gql from 'graphql-tag';

export const LDAP_CONFIG_FIELDS = `uid createdAt name ldapUrl bindDn searchBase emailAttribute emailDomain isActive hasBindPassword defaultRole { uid name }`;
export const LDAP_CONFIGS = gql`query LdapConfigs($filtering: LdapConfigFilterInput) {
  getLdapConfigs(filtering: $filtering) { status code message dataList { ${LDAP_CONFIG_FIELDS} } }
}`;
export const CREATE_LDAP_CONFIG = gql`mutation CreateLdapConfig($input: LdapConfigInput!) {
  createLdapConfig(input: $input) { status code message data { ${LDAP_CONFIG_FIELDS} } }
}`;
export const UPDATE_LDAP_CONFIG = gql`mutation UpdateLdapConfig($input: LdapConfigInput!) {
  updateLdapConfig(input: $input) { status code message data { ${LDAP_CONFIG_FIELDS} } }
}`;
export const DELETE_LDAP_CONFIG = gql`mutation DeleteLdapConfig($uid: UUID!) {
  deleteLdapConfig(uid: $uid) { status code message }
}`;
export const PULL_LDAP_USERS = gql`mutation PullLdapUsers($configUid: UUID!) {
  pullLdapUsers(configUid: $configUid) { status code message }
}`;
