import gql from 'graphql-tag';
import {basePageableGraphqlField} from '../../base.graphql';

/** Every message the system sent or tried to send (the outbox), for support and resending. */
export const SENT_NOTIFICATIONS_PAGE = gql`query SentNotificationsPage($searchDto: SearchDataDto!, $filtering: NotificationFilterInput) {
  getNotificationsPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message
    content { uid createdAt channel category categoryName status title subject message url emailTo phoneTo fullName attempts remarks sentTime isSent isRedacted receiverName }
    page { ${basePageableGraphqlField} }
  }
}`;

export const RESEND_NOTIFICATION = gql`mutation ResendNotification($uid: UUID!) {
  resendNotification(uid: $uid) { status code message }
}`;
