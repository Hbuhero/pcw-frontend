import gql from 'graphql-tag';
import {basePageableGraphqlField} from '../../base.graphql';

export const HIRE_PERIOD_FIELDS = `uid rentalUid rentalReference rentalTitle itemUid itemEquipmentUid itemEquipmentCode itemEquipmentName equipmentUid equipmentCode equipmentName substitute breakdownUid breakdownTitle startDate endDate notes createdAt`;
export const RENTAL_FIELDS = `uid reference title customerUid customerName siteName siteAddress periodType startDate plannedEndDate endedOn
  status operatorPaymentMode notes createdAt updatedAt missingEquipmentLogs workLogState
  items {uid equipmentUid equipmentCode equipmentName agreedDailyRate currencyCode missingPrice hirePeriods {${HIRE_PERIOD_FIELDS}}}`;
export const RENTAL_PAGE = gql`query RentalPage($searchDto:SearchDataDto!,$filtering:RentalFilterInput) {
  getRentalPageable(searchDto:$searchDto,filters:$filtering) {status code message content {${RENTAL_FIELDS}} page { ${basePageableGraphqlField} }}
}`;
export const RENTAL_SUMMARY = gql`query RentalSummary($filtering:RentalFilterInput) {
  getRentalSummary(filters:$filtering) {status code message data {total active activeItems endingSoon missingLogs ended cancelled rentalsWithMissingPrices itemsWithMissingPrices}}
}`;
export {EQUIPMENT_AVAILABILITY_PAGE as EQUIPMENT_CHOICES} from '../equipment/equipment.graphql';

export const RENTAL_DETAIL = gql`query RentalDetail($uid:UUID!) {
  getRental(uid:$uid) { status code message data { ${RENTAL_FIELDS} } }
}`;
export const SAVE_RENTAL = gql`mutation SaveRental($input:RentalInput!) {
  createUpdateRental(input:$input) { status code message data { ${RENTAL_FIELDS} } }
}`;
export const EXTEND_RENTAL = gql`mutation ExtendRental($input:ExtendRentalInput!) {
  extendRental(input:$input) { status code message data { ${RENTAL_FIELDS} } }
}`;
export const CANCEL_RENTAL = gql`mutation CancelRental($input:CancelRentalInput!) {
  cancelRental(input:$input) { status code message data { ${RENTAL_FIELDS} } }
}`;
export const END_RENTAL = gql`mutation EndRental($input:EndRentalInput!) {
  endRental(input:$input) { status code message data { ${RENTAL_FIELDS} } }
}`;
export const RELEASE_HIRE_PERIOD = gql`mutation ReleaseHirePeriod($input:ReleaseHirePeriodInput!) {
  releaseHirePeriod(input:$input) { status code message data { ${HIRE_PERIOD_FIELDS} } }
}`;
export const RETURN_RENTAL_ITEM = gql`mutation ReturnRentalItem($input:ReturnRentalItemInput!) {
  returnRentalItem(input:$input) { status code message data { ${HIRE_PERIOD_FIELDS} } }
}`;
