import gql from 'graphql-tag';
import {basePageableGraphqlField, responseField} from '../../base.graphql';

export const EQUIPMENT_FIELDS = `uid code name description dailyRate currency active createdAt updatedAt createdByName updatedByName`;

export const EQUIPMENT_PAGE = gql`query EquipmentPage($searchDto:SearchDataDto!,$filtering:EquipmentFilterInput) {
  getEquipmentPageable(searchDto:$searchDto,filters:$filtering) { ${responseField} content { ${EQUIPMENT_FIELDS} } page { ${basePageableGraphqlField} } }
}`;

export const EQUIPMENT_DETAIL = gql`query EquipmentDetail($uid:UUID!) {
  getEquipment(uid:$uid) { ${responseField} data { ${EQUIPMENT_FIELDS} } }
}`;

export const SAVE_EQUIPMENT = gql`mutation SaveEquipment($input:EquipmentInput!) {
  createUpdateEquipment(input:$input) { ${responseField} data { ${EQUIPMENT_FIELDS} } }
}`;

/** Picker for rental, work-log and operator forms. */
export const EQUIPMENT_CHOICE_FIELDS = `uid code name dailyRate currency active`;
export const EQUIPMENT_CHOICE_PAGE = gql`query EquipmentChoicePage($searchDto:SearchDataDto!,$filtering:EquipmentFilterInput) {
  getEquipmentPageable(searchDto:$searchDto,filters:$filtering) { status code message content { ${EQUIPMENT_CHOICE_FIELDS} } page { number numberOfPages totalElements } }
}`;
export const EQUIPMENT_CHOICE = gql`query EquipmentChoice($uid:UUID!) {
  getEquipment(uid:$uid) { status code message data { ${EQUIPMENT_CHOICE_FIELDS} } }
}`;

export const EQUIPMENT_AVAILABILITY_PAGE = gql`query EquipmentAvailabilityPage($from:DateTime!,$until:DateTime,$searchDto:SearchDataDto!,$filtering:EquipmentFilterInput) {
  getEquipmentAvailabilityPageable(from:$from,until:$until,searchDto:$searchDto,filters:$filtering) {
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
