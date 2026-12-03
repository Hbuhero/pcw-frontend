import gql from 'graphql-tag';

/** Existing, permission-scoped backend reads. No synthetic dashboard totals. */
export const DASHBOARD_RENTALS = gql`query DashboardRentals($searchDto:SearchDataDto!) {
  getDashboardActiveRentalPageable(searchDto:$searchDto) {
    status code message content { uid reference title customerName startDate status items { uid } } page { number totalElements }
  }
}`;

export const DASHBOARD_BREAKDOWNS = gql`query DashboardBreakdowns($searchDto:SearchDataDto!,$filtering:BreakdownFilterInput) {
  getBreakdownPageable(searchDto:$searchDto,filters:$filtering) {
    status code message content { uid title equipmentCode equipmentName rentalUid occurredAt description open resolvedAt } page { number totalElements }
  }
}`;

export const DASHBOARD_ACTIVITY = gql`query DashboardActivity($searchDto:SearchDataDto!,$filtering:AuditLogFilterInput) {
  getMyActivityPageable(searchDto:$searchDto,filtering:$filtering) {
    status code message content { uid actorName actorEmail action objectRepr objectUid appLabel modelName createdAt } page { number totalElements }
  }
}`;

export const DASHBOARD_SUMMARY = gql`query DashboardSummary($workDate:Date!){
  getDashboardSummary(workDate:$workDate){status code message data {activeRentals workingEquipment missingLogs availableEquipment heldEquipment unavailableEquipment openBreakdowns overdueMaintenance}}
}`;
