import gql from 'graphql-tag';
import {basePageableGraphqlField} from '../../base.graphql';

export const MAINTENANCE_FIELDS = `uid reference equipmentUid equipmentCode equipmentName taskType title dueDate assigneeUid assigneeName
  notes breakdownUid status startedAt completedAt cancelledAt cancellationReason performedWork costAmount currencyCode createdAt updatedAt`;
export const MAINTENANCE_PAGE = gql`query MaintenancePage($searchDto:SearchDataDto!,$filtering:MaintenanceFilterInput) {
  getMaintenanceTaskPageable(searchDto:$searchDto,filters:$filtering) {status code message content {${MAINTENANCE_FIELDS}} page { ${basePageableGraphqlField} }}
}`;
export const MAINTENANCE_SUMMARY = gql`query MaintenanceSummary($filtering:MaintenanceFilterInput) {
  getMaintenanceSummary(filters:$filtering) {status code message data {overdue dueSoon inProgress}}
}`;
export const MAINTENANCE_ASSIGNEES = gql`query MaintenanceAssignees($searchDto:SearchDataDto!,$search:String) {
  getMaintenanceAssigneePageable(searchDto:$searchDto,search:$search) {status code message content {uid name} page {number totalElements}}
}`;
export const MAINTENANCE_HISTORY = gql`query MaintenanceHistory($uid:UUID!,$searchDto:SearchDataDto!) {
  getMaintenanceHistoryPageable(uid:$uid,searchDto:$searchDto) {status code message content {uid actorName action createdAt objectRepr changes} page {number totalElements}}
}`;

export const MAINTENANCE_DETAIL = gql`query MaintenanceDetail($uid:UUID!) {
  getMaintenanceTask(uid:$uid) { status code message data { ${MAINTENANCE_FIELDS} } }
}`;
export const SAVE_MAINTENANCE_TASK = gql`mutation SaveMaintenanceTask($input:MaintenanceTaskInput!) {
  createUpdateMaintenanceTask(input:$input) { status code message data { ${MAINTENANCE_FIELDS} } }
}`;
export const START_MAINTENANCE = gql`mutation StartMaintenance($input:MaintenanceTransitionInput!) {
  startMaintenance(input:$input) { status code message data { uid } }
}`;
export const COMPLETE_MAINTENANCE = gql`mutation CompleteMaintenance($input:MaintenanceTransitionInput!) {
  completeMaintenance(input:$input) { status code message data { uid } }
}`;
export const CANCEL_MAINTENANCE = gql`mutation CancelMaintenance($input:MaintenanceTransitionInput!) {
  cancelMaintenance(input:$input) { status code message data { uid } }
}`;
