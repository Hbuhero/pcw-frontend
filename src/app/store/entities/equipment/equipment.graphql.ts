import gql from 'graphql-tag';

export const EQUIPMENT_AVAILABILITY_PAGE = gql`query EquipmentAvailabilityPage($from:DateTime!,$until:DateTime,$searchDto:SearchDataDto!,$filters:EquipmentFilterInput) {
  getEquipmentAvailabilityPageable(from:$from,until:$until,searchDto:$searchDto,filters:$filters) {
    status code message content {equipmentUid code name evaluatedAt availableForAssignment operationallyReady hired onHire hireRentalNumber currentRentalNumber currentUnavailabilityReason currentRentalItemUid currentHirePeriodUid}
    page {number totalElements}
  }
}`;

export const RECORD_EQUIPMENT_UNAVAILABILITY = gql`mutation RecordEquipmentUnavailability($input:EquipmentUnavailabilityInput!) {
  createUpdateEquipmentUnavailability(input:$input) { status code message data { uid equipmentUid startedAt endedAt reason notes } }
}`;
export const END_EQUIPMENT_UNAVAILABILITY = gql`mutation EndEquipmentUnavailability($uid:UUID!,$endedAt:DateTime!,$reason:String!) {
  endEquipmentUnavailability(uid:$uid,endedAt:$endedAt,reason:$reason) { status code message data { uid endedAt reason } }
}`;
