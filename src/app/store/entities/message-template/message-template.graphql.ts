import gql from 'graphql-tag';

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
