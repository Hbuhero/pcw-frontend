import gql from 'graphql-tag';
/** Selections for existing, permission-scoped backend reads. No synthetic dashboard totals. */
export const DASHBOARD_RENTALS = {
  field: 'getDashboardActiveRentalPageable', filter: 'RentalFilterInput',
  selection: 'uid reference title customerName startDate status items { uid }',
} as const;

export const DASHBOARD_AVAILABILITY = {
  field: 'getEquipmentAvailabilityPageable',
  selection: 'equipmentUid code name evaluatedAt operationallyReady onHire availableForAssignment currentUnavailabilityReason currentRentalNumber',
} as const;

export const DASHBOARD_BREAKDOWNS = {
  field: 'getBreakdownPageable', filter: 'BreakdownFilterInput',
  selection: 'uid title equipmentCode equipmentName rentalUid occurredAt description open resolvedAt',
} as const;

export const DASHBOARD_ACTIVITY = {
  field: 'getMyActivityPageable', filter: 'AuditLogFilterInput',
  selection: 'uid actorName actorEmail action objectRepr objectUid appLabel modelName createdAt',
} as const;

export const DASHBOARD_SUMMARY = gql`query DashboardSummary($workDate:Date!){
  getDashboardSummary(workDate:$workDate){status code message data {activeRentals workingEquipment missingLogs availableEquipment heldEquipment unavailableEquipment openBreakdowns overdueMaintenance}}
}`;
