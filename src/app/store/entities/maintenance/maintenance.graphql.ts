import gql from 'graphql-tag';

export const MAINTENANCE_FIELDS = `uid reference equipmentUid equipmentCode equipmentName taskType title dueDate assigneeUid assigneeName
  notes breakdownUid status startedAt completedAt cancelledAt cancellationReason performedWork costAmount currencyCode createdAt updatedAt`;
export const MAINTENANCE_PAGE = gql`query MaintenancePage($searchDto:SearchDataDto!,$filters:MaintenanceFilterInput) {
  getMaintenanceTaskPageable(searchDto:$searchDto,filters:$filters) {status code message content {${MAINTENANCE_FIELDS}} page {number totalElements}}
}`;
export const MAINTENANCE_SUMMARY = gql`query MaintenanceSummary($filters:MaintenanceFilterInput) {
  getMaintenanceSummary(filters:$filters) {status code message data {overdue dueSoon inProgress}}
}`;
export const MAINTENANCE_ASSIGNEES = gql`query MaintenanceAssignees($searchDto:SearchDataDto!,$search:String) {
  getMaintenanceAssigneePageable(searchDto:$searchDto,search:$search) {status code message content {uid name} page {number totalElements}}
}`;
export const MAINTENANCE_HISTORY = gql`query MaintenanceHistory($uid:UUID!,$searchDto:SearchDataDto!) {
  getMaintenanceHistoryPageable(uid:$uid,searchDto:$searchDto) {status code message content {uid actorName action createdAt objectRepr changes} page {number totalElements}}
}`;
