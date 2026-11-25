import gql from 'graphql-tag';

export const HIRE_PERIOD_FIELDS = `uid rentalUid rentalReference rentalTitle itemUid itemEquipmentUid itemEquipmentCode itemEquipmentName equipmentUid equipmentCode equipmentName substitute breakdownUid breakdownTitle startDate endDate notes createdAt`;
export const RENTAL_FIELDS = `uid reference title customerUid customerName siteName siteAddress periodType startDate plannedEndDate endedOn
  status operatorPaymentMode notes createdAt updatedAt missingEquipmentLogs workLogState
  items {uid equipmentUid equipmentCode equipmentName agreedDailyRate currencyCode missingPrice hirePeriods {${HIRE_PERIOD_FIELDS}}}`;
export const RENTAL_PAGE = gql`query RentalPage($searchDto:SearchDataDto!,$filters:RentalFilterInput) {
  getRentalPageable(searchDto:$searchDto,filters:$filters) {status code message content {${RENTAL_FIELDS}} page {number totalElements}}
}`;
export const RENTAL_SUMMARY = gql`query RentalSummary($filters:RentalFilterInput) {
  getRentalSummary(filters:$filters) {status code message data {total active activeItems endingSoon missingLogs ended cancelled rentalsWithMissingPrices itemsWithMissingPrices}}
}`;
export {EQUIPMENT_AVAILABILITY_PAGE as EQUIPMENT_CHOICES} from '../equipment/equipment.graphql';
