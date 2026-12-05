import gql from 'graphql-tag';

/** The old (pre-worksheet) work log, kept only for the dashboard's work panels until the dashboard is reworked. */

export const WORK_FIELDS = `uid kind workDate workDayUid dayDate rentalUid rentalReference rentalTitle customerName itemUid itemEquipmentUid itemEquipmentCode itemEquipmentName
  expectedDayMinutes expectedNightMinutes expectedExtensionMinutes breakdownUid dayComplete equipmentUid equipmentCode equipmentName substitute operatorUid operatorName dayMinutes nightMinutes extensionMinutes totalMinutes
  notes voidedAt voidReason correctionReason correctionActor createdAt updatedAt`;

export const WORK_PAGE = gql`query WorkPage($searchDto:SearchDataDto!,$filtering:WorkFilterInput) {
  getWorkEntryPageable(searchDto:$searchDto,filters:$filtering) { status code message content { ${WORK_FIELDS} } page { number totalElements } }
}`;
export const MISSING_PAGE = gql`query MissingPage($workDate:Date!,$searchDto:SearchDataDto!,$filtering:WorkFilterInput) {
  getMissingWorkLogPageable(workDate:$workDate,searchDto:$searchDto,filters:$filtering) {
    status code message content { itemUid logState rentalUid rentalReference rentalTitle customerName itemEquipmentCode itemEquipmentName actualEquipmentUid actualEquipmentCode actualEquipmentName hirePeriodUid } page { number totalElements }
  }
}`;
