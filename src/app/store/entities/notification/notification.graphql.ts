import gql from 'graphql-tag';

export const UNREAD = gql`query PcwUnreadCount { getMyUnreadNotificationCount { status data { unread } } }`;

export const INBOX = gql`query PcwInbox($searchDto: SearchDataDto!) {
  getMyInAppNotificationsPageable(searchDto: $searchDto) {
    status message
    content { uid title subject message url categoryName isRead createdAt }
  }
}`;

export const MARK_READ = gql`mutation PcwMarkRead($uid: UUID, $readAll: Boolean) {
  markInAppNotificationRead(uid: $uid, readAll: $readAll) { status message }
}`;
