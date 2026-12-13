import gql from 'graphql-tag';
import {DocumentNode} from 'graphql';

export const WORKSHEET = gql`query Worksheet($rentalUid: UUID!, $dateFrom: Date!, $dateTo: Date!) {
  getWorksheet(rentalUid: $rentalUid, dateFrom: $dateFrom, dateTo: $dateTo) { status code message data {
    rentalUid reference title status customerUid customerName customerTin siteName startDate plannedEndDate endedOn
    revision vatPercent currency dateFrom dateTo sites
    lines { itemUid equipmentUid code name dailyRate currency extraHourRate
      units { equipmentUid code name startDate endDate own active returnedOn } }
    marks { itemUid equipmentUid workDate mark hours }
    extraHours { itemUid workDate hours dayPrice }
    remarks { itemUid workDate text }
    siteMoves { itemUid equipmentUid movedOn siteName }
    offHires { uid itemUid startDate endDate }
    trips { uid tripDate equipmentUid equipmentCode equipmentName tripCount pricePerTrip total origin destination }
  } }
}`;

export const WORKSHEET_RENTALS = gql`query WorksheetRentals($searchDto: SearchDataDto!, $filtering: RentalFilterInput) {
  getRentalPageable(searchDto: $searchDto, filters: $filtering) { status code message
    content { uid title reference customerName status startDate } page { totalElements } }
}`;


export const SAVE_WORKSHEET_CELLS = gql`mutation SaveWorksheetCells($input: SaveWorksheetCellsInput!) {
  saveWorksheetCells(input: $input) { status code message data { revision } }
}`;

/** One static mutation per worksheet command; each returns the sheet's new revision. */
export const SET_WORKSHEET_REMARK = gql`mutation SetWorksheetRemark($input: SetWorksheetRemarkInput!) {
  setWorksheetRemark(input: $input) { status code message data { revision } }
}`;
export const SET_WORKSHEET_EXTRA_HOURS_DAY = gql`mutation SetWorksheetExtraHoursDay($input: SetWorksheetExtraHoursDayInput!) {
  setWorksheetExtraHoursDay(input: $input) { status code message data { revision } }
}`;
export const SET_WORKSHEET_EXTRA_HOUR_RATE = gql`mutation SetWorksheetExtraHourRate($input: SetWorksheetExtraHourRateInput!) {
  setWorksheetExtraHourRate(input: $input) { status code message data { revision } }
}`;
export const ADD_WORKSHEET_MACHINE = gql`mutation AddWorksheetMachine($input: AddWorksheetMachineInput!) {
  addWorksheetMachine(input: $input) { status code message data { revision } }
}`;
export const REPLACE_WORKSHEET_MACHINE = gql`mutation ReplaceWorksheetMachine($input: ReplaceWorksheetMachineInput!) {
  replaceWorksheetMachine(input: $input) { status code message data { revision } }
}`;
export const ACTIVATE_WORKSHEET_MACHINE = gql`mutation ActivateWorksheetMachine($input: WorksheetMachineInput!) {
  activateWorksheetMachine(input: $input) { status code message data { revision } }
}`;
export const MARK_WORKSHEET_MACHINE_RETURNED = gql`mutation MarkWorksheetMachineReturned($input: WorksheetMachineInput!) {
  markWorksheetMachineReturned(input: $input) { status code message data { revision } }
}`;
export const REMOVE_WORKSHEET_MACHINE = gql`mutation RemoveWorksheetMachine($input: WorksheetMachineInput!) {
  removeWorksheetMachine(input: $input) { status code message data { revision } }
}`;
export const RECORD_WORKSHEET_OFF_HIRE = gql`mutation RecordWorksheetOffHire($input: RecordWorksheetOffHireInput!) {
  recordWorksheetOffHire(input: $input) { status code message data { revision } }
}`;
export const RECORD_WORKSHEET_BACK_ON_HIRE = gql`mutation RecordWorksheetBackOnHire($input: RecordWorksheetBackOnHireInput!) {
  recordWorksheetBackOnHire(input: $input) { status code message data { revision } }
}`;
export const DELETE_WORKSHEET_OFF_HIRE = gql`mutation DeleteWorksheetOffHire($input: WorksheetRecordInput!) {
  deleteWorksheetOffHire(input: $input) { status code message data { revision } }
}`;
export const CLEAR_WORKSHEET_OFF_HIRE_RANGE = gql`mutation ClearWorksheetOffHireRange($input: ClearWorksheetOffHireRangeInput!) {
  clearWorksheetOffHireRange(input: $input) { status code message data { revision } }
}`;
export const DELETE_WORKSHEET_TRIP = gql`mutation DeleteWorksheetTrip($input: WorksheetRecordInput!) {
  deleteWorksheetTrip(input: $input) { status code message data { revision } }
}`;
export const MOVE_WORKSHEET_SITE = gql`mutation MoveWorksheetSite($input: MoveWorksheetSiteInput!) {
  moveWorksheetSite(input: $input) { status code message data { revision } }
}`;
export const LOG_WORKSHEET_TRIP = gql`mutation LogWorksheetTrip($input: LogWorksheetTripInput!) {
  logWorksheetTrip(input: $input) { status code message data { revision } }
}`;
export const CLEAR_WORKSHEET_MONTH = gql`mutation ClearWorksheetMonth($input: ClearWorksheetMonthInput!) {
  clearWorksheetMonth(input: $input) { status code message data { revision } }
}`;

export const WORKSHEET_COMMANDS: Record<string, DocumentNode> = {
  setWorksheetRemark: SET_WORKSHEET_REMARK,
  setWorksheetExtraHoursDay: SET_WORKSHEET_EXTRA_HOURS_DAY,
  setWorksheetExtraHourRate: SET_WORKSHEET_EXTRA_HOUR_RATE,
  addWorksheetMachine: ADD_WORKSHEET_MACHINE,
  replaceWorksheetMachine: REPLACE_WORKSHEET_MACHINE,
  activateWorksheetMachine: ACTIVATE_WORKSHEET_MACHINE,
  markWorksheetMachineReturned: MARK_WORKSHEET_MACHINE_RETURNED,
  removeWorksheetMachine: REMOVE_WORKSHEET_MACHINE,
  recordWorksheetOffHire: RECORD_WORKSHEET_OFF_HIRE,
  recordWorksheetBackOnHire: RECORD_WORKSHEET_BACK_ON_HIRE,
  deleteWorksheetOffHire: DELETE_WORKSHEET_OFF_HIRE,
  clearWorksheetOffHireRange: CLEAR_WORKSHEET_OFF_HIRE_RANGE,
  deleteWorksheetTrip: DELETE_WORKSHEET_TRIP,
  moveWorksheetSite: MOVE_WORKSHEET_SITE,
  logWorksheetTrip: LOG_WORKSHEET_TRIP,
  clearWorksheetMonth: CLEAR_WORKSHEET_MONTH,
};
