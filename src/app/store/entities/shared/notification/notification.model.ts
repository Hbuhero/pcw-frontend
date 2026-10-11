export interface NotificationModel {
  id?: string
  uniqueId?: string
  title?: string
  message?: string
  viewed?: string
  type?: NotificationType
  relatedUuid?: string
  createdDate?: string
}

export enum NotificationType {
  PLANNING = "PLANNING",
  POOL_ORDERS = "POOL_ORDERS",
  BILLATERAL_SHORTAGE = "BILLATERAL_SHORTAGE",
  BILLATERAL_EXTRA = "BILLATERAL_EXTRA"
}
