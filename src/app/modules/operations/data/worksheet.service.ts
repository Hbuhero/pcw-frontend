import {Injectable, inject} from '@angular/core';
import gql from 'graphql-tag';
import {PcwApiService} from '../../../shared/domain/pcw-api.service';
import {searchDto} from '../../../shared/domain/operational-date';
import {DayMark, EquipmentChoice, RentalChoice, SheetDraft, Worksheet} from '../../../shared/domain/worksheet.model';

const WORKSHEET = gql`query Worksheet($rentalUid: UUID!, $dateFrom: Date!, $dateTo: Date!) {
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

const RENTALS = gql`query WorksheetRentals($searchDto: SearchDataDto!, $filters: RentalFilterInput) {
  getRentalPageable(searchDto: $searchDto, filters: $filters) { status code message
    content { uid title reference customerName status startDate } page { totalElements } }
}`;

type Raw<T> = {[K in keyof T]: T[K] extends number | null ? string | number | null : T[K] extends Array<infer U> ? Array<Raw<U>> : T[K]};
const num = (value: string | number | null | undefined): number | null =>
  value === null || value === undefined || value === '' ? null : Number(value);

/** Every command the sheet sends besides the grid save; the field names match the API. */
export type WorksheetCommand =
  | {field: 'setWorksheetRemark'; input: {itemUid: string | null; workDate: string; text: string}}
  | {field: 'setWorksheetExtraHoursDay'; input: {itemUid: string; workDate: string; hours: string; dayPrice: string | null}}
  | {field: 'setWorksheetExtraHourRate'; input: {itemUid: string; rate: string | null}}
  | {field: 'addWorksheetMachine'; input: {equipmentUid: string; dailyRate: string | null; startDate: string}}
  | {field: 'replaceWorksheetMachine'; input: {itemUid: string; equipmentUid: string; startDate: string}}
  | {field: 'activateWorksheetMachine' | 'markWorksheetMachineReturned' | 'removeWorksheetMachine'; input: {itemUid: string; equipmentUid: string}}
  | {field: 'recordWorksheetOffHire'; input: {itemUid: string; lastDayOnSite: string; backOnSite: string | null}}
  | {field: 'recordWorksheetBackOnHire'; input: {itemUid: string; backOnSite: string}}
  | {field: 'deleteWorksheetOffHire' | 'deleteWorksheetTrip'; input: {uid: string}}
  | {field: 'moveWorksheetSite'; input: {itemUid: string; equipmentUid: string; movedOn: string; siteName: string}}
  | {field: 'logWorksheetTrip'; input: {tripDate: string; equipmentUid: string; tripCount: number; pricePerTrip: string; origin: string; destination: string}}
  | {field: 'clearWorksheetMonth'; input: {year: number; month: number}};

const INPUT_TYPES: Record<WorksheetCommand['field'], string> = {
  setWorksheetRemark: 'SetWorksheetRemarkInput', setWorksheetExtraHoursDay: 'SetWorksheetExtraHoursDayInput',
  setWorksheetExtraHourRate: 'SetWorksheetExtraHourRateInput', addWorksheetMachine: 'AddWorksheetMachineInput',
  replaceWorksheetMachine: 'ReplaceWorksheetMachineInput', activateWorksheetMachine: 'WorksheetMachineInput',
  markWorksheetMachineReturned: 'WorksheetMachineInput', removeWorksheetMachine: 'WorksheetMachineInput',
  recordWorksheetOffHire: 'RecordWorksheetOffHireInput', recordWorksheetBackOnHire: 'RecordWorksheetBackOnHireInput',
  deleteWorksheetOffHire: 'WorksheetRecordInput', deleteWorksheetTrip: 'WorksheetRecordInput',
  moveWorksheetSite: 'MoveWorksheetSiteInput', logWorksheetTrip: 'LogWorksheetTripInput', clearWorksheetMonth: 'ClearWorksheetMonthInput',
};

/** The work sheet API. Every write carries the revision it was based on (code 10600 when stale). */
@Injectable({providedIn: 'root'})
export class WorksheetService {
  private readonly api = inject(PcwApiService);
  static readonly STALE = 10600;

  async load(rentalUid: string, dateFrom: string, dateTo: string): Promise<Worksheet> {
    const raw = await this.api.read<Raw<Worksheet>>(WORKSHEET, 'getWorksheet', {rentalUid, dateFrom, dateTo});
    return {
      ...raw,
      revision: Number(raw.revision), vatPercent: Number(raw.vatPercent),
      lines: raw.lines.map(line => ({...line, dailyRate: num(line.dailyRate), extraHourRate: num(line.extraHourRate), units: line.units as Worksheet['lines'][number]['units']})),
      marks: raw.marks.map(row => ({...row, mark: row.mark as DayMark, hours: num(row.hours)})),
      extraHours: raw.extraHours.map(row => ({...row, hours: Number(row.hours), dayPrice: num(row.dayPrice)})),
      trips: raw.trips.map(row => ({...row, tripCount: Number(row.tripCount), pricePerTrip: Number(row.pricePerTrip), total: Number(row.total)})),
    } as Worksheet;
  }

  async rentals(search = ''): Promise<RentalChoice[]> {
    const page = await this.api.readPage<RentalChoice>(RENTALS, 'getRentalPageable', {
      searchDto: searchDto(1, 100, 'startDate'), filters: search.trim() ? {search: search.trim()} : {},
    });
    return page.items.filter(row => row.status !== 'CANCELLED');
  }

  async equipment(search = ''): Promise<EquipmentChoice[]> {
    const page = await this.api.page<{uid: string; code: string; name: string; dailyRate: string | null; currency: string | null; active: boolean}>(
      'getEquipmentPageable', 'EquipmentFilterInput', 'uid code name dailyRate currency active',
      {size: 100, sortBy: 'code', sortDirection: 'ASC', filtering: search.trim() ? {search: search.trim()} : {}});
    return page.items.filter(row => row.active).map(row => ({...row, dailyRate: num(row.dailyRate), currency: row.currency || ''}));
  }

  /** Save the grid's edits in one request; answers the new revision. */
  async saveCells(sheet: Worksheet, draft: SheetDraft): Promise<number> {
    const marks = Object.entries(draft.marks).map(([key, value]) => {
      const [itemUid, equipmentUid, workDate] = key.split('|');
      return {itemUid, equipmentUid, workDate, mark: value.mark, hours: value.mark === 'HOURLY' && value.hours != null ? String(value.hours) : null};
    });
    const extraHours = Object.entries(draft.extra).map(([key, hours]) => {
      const [itemUid, workDate] = key.split('|');
      return {itemUid, workDate, hours: hours ? String(hours) : null};
    });
    const rates = Object.entries(draft.rates).map(([itemUid, dailyRate]) => ({itemUid, dailyRate: String(dailyRate)}));
    const result = await this.api.command<{revision: number}>('saveWorksheetCells', 'SaveWorksheetCellsInput',
      {rentalUid: sheet.rentalUid, expectedRevision: sheet.revision, marks, extraHours, rates}, 'revision');
    return result.revision;
  }

  async run(sheet: Worksheet, command: WorksheetCommand): Promise<number> {
    const result = await this.api.command<{revision: number}>(command.field, INPUT_TYPES[command.field],
      {rentalUid: sheet.rentalUid, expectedRevision: sheet.revision, ...command.input}, 'revision');
    return result.revision;
  }
}
