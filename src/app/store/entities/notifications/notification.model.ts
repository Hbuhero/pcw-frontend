export interface InAppNotification {
  id: string;
  uuid?: string;
  title?: string;
  message?: string;
  viewed?: Boolean;
  notificationType?: InAppNotificationTypeChoices;
  callbackItemId?: string;
  createdAt?: string;
}

export interface NotificationSummary {
  totalUnread: number;
  totalRead: number;
}

export enum InAppNotificationTypeChoices {
  ComplaintNotification = 'ComplaintNotification',
  General = 'GENERAL',
  Accounts = 'ACCOUNTS',
  Meetings = 'MEETINGS',
  Payments = 'PAYMENTS',
  Reports = 'REPORTS',
  Inquiry = 'INQUIRY'
}
