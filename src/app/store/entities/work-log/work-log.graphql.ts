import gql from 'graphql-tag';
import {HIRE_PERIOD_FIELDS} from '../rental/rental.graphql';

export const WORK_FIELDS = `uid kind workDate workDayUid dayDate rentalUid rentalReference rentalTitle customerName itemUid itemEquipmentUid itemEquipmentCode itemEquipmentName
  expectedDayMinutes expectedNightMinutes expectedExtensionMinutes breakdownUid dayComplete equipmentUid equipmentCode equipmentName substitute operatorUid operatorName dayMinutes nightMinutes extensionMinutes totalMinutes
  notes voidedAt voidReason correctionReason correctionActor createdAt updatedAt`;
export const WORK_DAY_FIELDS = `uid workDate rentalUid itemUid equipmentCode equipmentName expectedDayMinutes expectedNightMinutes expectedExtensionMinutes
  loggedDayMinutes loggedNightMinutes loggedExtensionMinutes remainingDayMinutes remainingNightMinutes dayUnits interrupted notes`;
export const INCIDENT_FIELDS = `uid reference title equipmentUid equipmentCode equipmentName workDayUid workDate rentalUid rentalReference rentalTitle itemUid
  occurredAt resolvedAt description repairNotes repairCost currencyCode open replacementEquipmentUid replacementEquipmentCode replacementEquipmentName replacementFrom
  createdAt updatedAt`;
const page = (fields:string) => `status code message content { ${fields} } page { number totalElements }`;

export const WORK_PAGE = gql`query WorkPage($searchDto:SearchDataDto!,$filters:WorkFilterInput) {
  getWorkEntryPageable(searchDto:$searchDto,filters:$filters) { ${page(WORK_FIELDS)} }
}`;
export const WORK_DAY = gql`query WorkDay($uid:UUID!) {
  getWorkDay(uid:$uid) { status code message data { ${WORK_DAY_FIELDS} } }
}`;
export const INTERRUPTED_DAYS = gql`query InterruptedDays($itemUid:UUID!,$searchDto:SearchDataDto!) {
  getInterruptedWorkDayPageable(itemUid:$itemUid,searchDto:$searchDto) { ${page(WORK_DAY_FIELDS)} }
}`;
export const MISSING_PAGE = gql`query MissingPage($workDate:Date!,$searchDto:SearchDataDto!,$filters:WorkFilterInput) {
  getMissingWorkLogPageable(workDate:$workDate,searchDto:$searchDto,filters:$filters) {
    ${page('itemUid logState rentalUid rentalReference rentalTitle customerName itemEquipmentCode itemEquipmentName actualEquipmentUid actualEquipmentCode actualEquipmentName hirePeriodUid')}
  }
}`;
export const DAILY_SUMMARY = gql`query DailySummary($workDate:Date!,$rentalUid:UUID,$filters:WorkFilterInput) {
  getDailyWorkSummary(workDate:$workDate,rentalUid:$rentalUid,filters:$filters) { status code message data {total missing down logged dayMinutes nightMinutes extensionMinutes operators workingEquipment} }
}`;
export const WORK_TOTALS = gql`query WorkTotals($rentalUid:UUID,$itemUid:UUID,$dateFrom:Date,$dateTo:Date) {
  getWorkTotals(rentalUid:$rentalUid,itemUid:$itemUid,dateFrom:$dateFrom,dateTo:$dateTo) { status code message data {days dayUnits extensionMinutes extensionDays totalUnits} }
}`;
export const HIRE_PERIODS = gql`query HirePeriods($searchDto:SearchDataDto!,$itemUid:UUID,$rentalUid:UUID,$workDate:Date) {
  getHirePeriodPageable(searchDto:$searchDto,itemUid:$itemUid,rentalUid:$rentalUid,workDate:$workDate) { ${page(HIRE_PERIOD_FIELDS)} }
}`;
export const INCIDENT_PAGE = gql`query IncidentPage($searchDto:SearchDataDto!,$filters:BreakdownFilterInput) {
  getBreakdownPageable(searchDto:$searchDto,filters:$filters) { ${page(INCIDENT_FIELDS)} }
}`;
export const INCIDENT_SUMMARY = gql`query IncidentSummary($filters:BreakdownFilterInput) {
  getBreakdownSummary(filters:$filters) {status code message data {open resolved interruptingWork}}
}`;
export const WORK_EXPORT = gql`query WorkExport($searchDto:SearchDataDto!,$filters:WorkFilterInput){
  getWorkEntryExportPageable(searchDto:$searchDto,filters:$filters){${page(WORK_FIELDS)}}
}`;
