import {gql} from "graphql-tag";
import {basePageableGraphqlField, responseField} from "../../base.graphql";




export const GET_ALL_IN_APP_NOTIFICATION = gql`
query GetNotifications($filtering: NotificationFilteringObject!) {
  getNotifications(filtering: $filtering) {
    response {
      ${responseField}
    }
    page {
      ${basePageableGraphqlField}
    }
    data {
      id
      uuid
      title
      message
      viewed
      notificationType
      callbackItemId
      createdAt
    }
  }
}
`
export const GET_ALL_IN_APP_NOTIFICATION_SUMMARY = gql`
query GetNotificationSummary {
  getNotificationSummary{
    response {
      ${responseField}
    }

    data {
      totalUnread
      totalRead
    }
  }
}
`
export const MARK_AS_READ_NOTIFICATION = gql`
mutation MarkInAppNotificationAsRead($input: UnreadNotificationInputObject!) {
  markInAppNotificationAsRead(input: $input) {
    response {
      ${responseField}
    }
          data {
      id
      uuid
      title
      message
      viewed
      notificationType
      callbackItemId
      createdAt
    }

  }
}
`


export const VIEW_IN_APP_NOTIFICATION = gql`
mutation ViewInAppNotification($uniqueId: String!) {
  viewInAppNotification(uniqueId: $uniqueId) {
    response {
      ${responseField}
    }
  }
}
`


export const PUSH_NOTIFICATION_LISTENER = gql`
  subscription PushNotificationListener($receiverUuid: String!) {
    pushNotificationListener(receiverUuid:$receiverUuid){
      data{
        newNotification
        notificationUuid
        title
        message
        receiverUserUuid
      }
      response {
        ${responseField}
      }
    }
  }
`

export const MARK_INAPP_NOTIFICATION_AS_READ = gql`
mutation MarkInAppNotificationAsRead($input: UnreadNotificationInputObject!) {
  markInAppNotificationAsRead(input: $input) {
      data{
        id
        uuid
        newNotification
        notificationUuid
        title
        message
        receiverUserUuid
      }
      response {
        ${responseField}
      }    
  }
}
`