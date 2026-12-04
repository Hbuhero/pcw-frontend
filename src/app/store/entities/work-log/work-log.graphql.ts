import gql from 'graphql-tag';
import {basePageableGraphqlField} from '../../base.graphql';
import {HIRE_PERIOD_FIELDS} from '../rental/rental.graphql';

export const WORK_FIELDS = `uid kind workDate workDayUid dayDate rentalUid rentalReference rentalTitle customerName itemUid itemEquipmentUid itemEquipmentCode itemEquipmentName
  expectedDayMinutes expectedNightMinutes expectedExtensionMinutes breakdownUid dayComplete equipmentUid equipmentCode equipmentName substitute operatorUid operatorName dayMinutes nightMinutes extensionMinutes totalMinutes
  notes voidedAt voidReason correctionReason correctionActor createdAt updatedAt`;
export const WORK_DAY_FIELDS = `uid workDate rentalUid itemUid equipmentCode equipmentName expectedDayMinutes expectedNightMinutes expectedExtensionMinutes
  loggedDayMinutes loggedNightMinutes loggedExtensionMinutes remainingDayMinutes remainingNightMinutes dayUnits interrupted notes`;
export const INCIDENT_FIELDS = `uid reference title equipmentUid equipmentCode equipmentName workDayUid workDate rentalUid rentalReference rentalTitle itemUid
  occurredAt resolvedAt description repairNotes repairCost currencyCode open replacementEquipmentUid replacementEquipmentCode replacementEquipmentName replacementFrom
  createdAt updatedAt`;

export const WORK_PAGE = gql`query WorkPage($searchDto:SearchDataDto!,$filtering:WorkFilterInput) {
  getWorkEntryPageable(searchDto:$searchDto,filters:$filtering) { status code message content { ${WORK_FIELDS} } page { number totalElements } }
}`;
export const WORK_DAY = gql`query WorkDay($uid:UUID!) {
  getWorkDay(uid:$uid) { status code message data { ${WORK_DAY_FIELDS} } }
}`;
export const INTERRUPTED_DAYS = gql`query InterruptedDays($itemUid:UUID!,$searchDto:SearchDataDto!) {
  getInterruptedWorkDayPageable(itemUid:$itemUid,searchDto:$searchDto) { status code message content { ${WORK_DAY_FIELDS} } page { number totalElements } }
}`;
export const MISSING_PAGE = gql`query MissingPage($workDate:Date!,$searchDto:SearchDataDto!,$filtering:WorkFilterInput) {
  getMissingWorkLogPageable(workDate:$workDate,searchDto:$searchDto,filters:$filtering) {
    status code message content { itemUid logState rentalUid rentalReference rentalTitle customerName itemEquipmentCode itemEquipmentName actualEquipmentUid actualEquipmentCode actualEquipmentName hirePeriodUid } page { number totalElements }
  }
}`;
export const DAILY_SUMMARY = gql`query DailySummary($workDate:Date!,$rentalUid:UUID,$filtering:WorkFilterInput) {
  getDailyWorkSummary(workDate:$workDate,rentalUid:$rentalUid,filters:$filtering) { status code message data {total missing down logged dayMinutes nightMinutes extensionMinutes operators workingEquipment} }
}`;
export const WORK_TOTALS = gql`query WorkTotals($rentalUid:UUID,$itemUid:UUID,$dateFrom:Date,$dateTo:Date) {
  getWorkTotals(rentalUid:$rentalUid,itemUid:$itemUid,dateFrom:$dateFrom,dateTo:$dateTo) { status code message data {days dayUnits extensionMinutes extensionDays totalUnits} }
}`;
export const HIRE_PERIODS = gql`query HirePeriods($searchDto:SearchDataDto!,$itemUid:UUID,$rentalUid:UUID,$workDate:Date) {
  getHirePeriodPageable(searchDto:$searchDto,itemUid:$itemUid,rentalUid:$rentalUid,workDate:$workDate) { status code message content { ${HIRE_PERIOD_FIELDS} } page { number totalElements } }
}`;
export const INCIDENT_PAGE = gql`query IncidentPage($searchDto:SearchDataDto!,$filtering:BreakdownFilterInput) {
  getBreakdownPageable(searchDto:$searchDto,filters:$filtering) { status code message content { ${INCIDENT_FIELDS} } page { ${basePageableGraphqlField} } }
}`;
export const INCIDENT_SUMMARY = gql`query IncidentSummary($filtering:BreakdownFilterInput) {
  getBreakdownSummary(filters:$filtering) {status code message data {open resolved interruptingWork}}
}`;
export const WORK_EXPORT = gql`query WorkExport($searchDto:SearchDataDto!,$filtering:WorkFilterInput){
  getWorkEntryExportPageable(searchDto:$searchDto,filters:$filtering){status code message content { ${WORK_FIELDS} } page { number totalElements }}
}`;

export const SAVE_WORK_ENTRY = gql`mutation SaveWorkEntry($input:WorkEntryInput!) {
  createUpdateWorkEntry(input:$input) { status code message data { ${WORK_FIELDS} } }
}`;
export const VOID_WORK_ENTRY = gql`mutation VoidWorkEntry($input:VoidWorkEntryInput!) {
  voidWorkEntry(input:$input) { status code message data { ${WORK_FIELDS} } }
}`;
export const SAVE_WORK_DAY = gql`mutation SaveWorkDay($input:WorkDayInput!) {
  saveWorkDay(input:$input) { status code message data { ${WORK_DAY_FIELDS} } }
}`;
export const BREAKDOWN_DETAIL = gql`query BreakdownDetail($uid:UUID!) {
  getBreakdown(uid:$uid) { status code message data { ${INCIDENT_FIELDS} } }
}`;
export const REPORT_BREAKDOWN = gql`mutation ReportBreakdown($input:ReportBreakdownInput!) {
  reportBreakdown(input:$input) { status code message data { ${INCIDENT_FIELDS} } }
}`;
export const UPDATE_BREAKDOWN = gql`mutation UpdateBreakdown($input:UpdateBreakdownInput!) {
  updateBreakdown(input:$input) { status code message data { ${INCIDENT_FIELDS} } }
}`;
export const RESOLVE_BREAKDOWN = gql`mutation ResolveBreakdown($input:ResolveBreakdownInput!) {
  resolveBreakdown(input:$input) { status code message data { ${INCIDENT_FIELDS} } }
}`;
export const REPLACE_BROKEN_EQUIPMENT = gql`mutation ReplaceBrokenEquipment($input:ReplaceBrokenEquipmentInput!) {
  replaceBrokenEquipment(input:$input) { status code message data { ${INCIDENT_FIELDS} } }
}`;
