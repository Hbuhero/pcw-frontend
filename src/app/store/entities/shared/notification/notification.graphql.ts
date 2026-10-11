import {gql} from "graphql-tag";
import {basePageableGraphqlField, responseField} from "../../../base.graphql";

export const notificationFields = `
id
        uniqueId
        title
        message
        viewed
        type
        relatedUuid
        createdDate`

export const GET_ALL_IN_APP_NOTIFICATIONS = gql`
  query GetAllInAppNotifications($filtering: NotificationFilteringObject) {
    getAllInAppNotifications(filtering: $filtering) {
      response {
        ${responseField}
      }
      page {
        ${basePageableGraphqlField}
      }
      data {
        ${notificationFields}
      }
    }
  }`
