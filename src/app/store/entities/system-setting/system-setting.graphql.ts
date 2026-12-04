import gql from 'graphql-tag';

export const SETTING_FIELDS = `key group name description type value defaultValue isChanged choices minimum maximum public`;

export const SYSTEM_SETTINGS = gql`query SystemSettings($group: String) {
  getSystemSettings(group: $group) { status code message dataList { ${SETTING_FIELDS} } }
}`;

export const UPDATE_SYSTEM_SETTING = gql`mutation UpdateSystemSetting($key: String!, $value: GenericScalar!) {
  updateSystemSetting(key: $key, value: $value) { status code message data { ${SETTING_FIELDS} } }
}`;

export const RESET_SYSTEM_SETTING = gql`mutation ResetSystemSetting($key: String!) {
  resetSystemSetting(key: $key) { status code message data { ${SETTING_FIELDS} } }
}`;
