import { gql } from 'graphql-tag';
import { responseField } from '../../base.graphql';

export const SEND_OPERATOR_EMAIL_NOTIFICATION = gql`
  mutation SendOperatorEmailNotification($input: BulkOperatorEmailInput!) {
    sendOperatorEmailNotification(input: $input) {
      response {
        ${responseField}
      }
      data {
        recipientType
        subject
        title
        audienceMode
        notificationTypes
        totalRecipients
        queuedRecipients
        skippedRecipients
        campaignUuid
        taskId
      }
    }
  }
`;

export const GET_OPERATOR_NOTIFICATION_DASHBOARD = gql`
  query GetNotificationDashboardAnalytics(
    $filtering: OperatorNotificationDashboardFilterInput
  ) {
    getNotificationDashboardAnalytics(filtering: $filtering) {
      response {
        ${responseField}
      }
      data {
        totalCampaigns
        totalTargetedRecipients
        totalPublishedRecipients
        totalFailedRecipients
        totalSkippedRecipients
        successRate
        recentCampaigns {
          campaignUuid
          recipientType
          audienceMode
          notificationTypes
          status
          totalRecipients
          publishedRecipients
          failedRecipients
          skippedRecipients
          createdAt
          completedAt
          requestedByUserUuid
        }
      }
    }
  }
`;

export const GET_OPERATOR_NOTIFICATION_HISTORY = gql`
  query GetOperatorNotificationMessageHistory(
    $filtering: OperatorNotificationHistoryFilterInput
  ) {
    getOperatorNotificationMessageHistory(filtering: $filtering) {
      response {
        ${responseField}
      }
      data {
        totalCampaigns
        history {
          campaignUuid
          recipientType
          audienceMode
          notificationTypes
          subject
          title
          message
          status
          totalRecipients
          queuedRecipients
          publishedRecipients
          failedRecipients
          skippedRecipients
          requestedByUserUuid
          targetUserUuid
          createdAt
          startedAt
          completedAt
          errorSummary
        }
      }
    }
  }
`;
