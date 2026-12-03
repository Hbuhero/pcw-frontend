/** The monthly work sheet as the API returns it, plus the grid's unsaved edits. Dates are ISO `YYYY-MM-DD`. */

export type DayMark = 'FULL' | 'HALF' | 'BREAKDOWN' | 'HOURLY';
export const BILLABLE: ReadonlySet<DayMark> = new Set<DayMark>(['FULL', 'HALF', 'HOURLY']);
/** Tapping a day cycles through these, back to empty. */
export const MARK_CYCLE: Array<DayMark | null> = [null, 'FULL', 'HALF', 'BREAKDOWN', 'HOURLY'];

export interface SheetUnit {
  equipmentUid: string; code: string; name: string;
  startDate: string; endDate: string | null; own: boolean; active: boolean; returnedOn: string | null;
}
export interface SheetLine {
  itemUid: string; equipmentUid: string; code: string; name: string;
  dailyRate: number | null; currency: string; extraHourRate: number | null; units: SheetUnit[];
}
export interface SheetMark { itemUid: string; equipmentUid: string; workDate: string; mark: DayMark; hours: number | null; }
export interface SheetExtra { itemUid: string; workDate: string; hours: number; dayPrice: number | null; }
export interface SheetRemark { itemUid: string | null; workDate: string; text: string; }
export interface SheetSiteMove { itemUid: string; equipmentUid: string; movedOn: string; siteName: string; }
export interface SheetOffHire { uid: string; itemUid: string; startDate: string; endDate: string | null; }
export interface SheetTrip {
  uid: string; tripDate: string; equipmentUid: string; equipmentCode: string; equipmentName: string;
  tripCount: number; pricePerTrip: number; total: number; origin: string; destination: string;
}
export interface Worksheet {
  rentalUid: string; reference: string; title: string; status: string;
  customerUid: string; customerName: string; customerTin: string; siteName: string;
  startDate: string; plannedEndDate: string | null; endedOn: string | null;
  revision: number; vatPercent: number; currency: string; dateFrom: string; dateTo: string;
  lines: SheetLine[]; marks: SheetMark[]; extraHours: SheetExtra[]; remarks: SheetRemark[];
  siteMoves: SheetSiteMove[]; offHires: SheetOffHire[]; trips: SheetTrip[]; sites: string[];
}

/** Grid edits not yet saved: `null` clears a cell. Keys come from markKey / extraKey. */
export interface SheetDraft {
  marks: Record<string, {mark: DayMark | null; hours: number | null}>;
  extra: Record<string, number | null>;
  rates: Record<string, number>;
}
export const emptyDraft = (): SheetDraft => ({marks: {}, extra: {}, rates: {}});
export const draftSize = (draft: SheetDraft): number =>
  Object.keys(draft.marks).length + Object.keys(draft.extra).length + Object.keys(draft.rates).length;

export const markKey = (itemUid: string, equipmentUid: string, date: string): string => `${itemUid}|${equipmentUid}|${date}`;
export const extraKey = (itemUid: string, date: string): string => `${itemUid}|${date}`;
export const remarkKey = (itemUid: string | null, date: string): string => `${itemUid || 'transport'}|${date}`;

export interface RentalChoice { uid: string; title: string; reference: string; customerName: string; status: string; startDate: string; }
export interface EquipmentChoice { uid: string; code: string; name: string; dailyRate: number | null; currency: string; active: boolean; }

// ── Dates ────────────────────────────────────────────────────────────────────

const pad = (value: number): string => String(value).padStart(2, '0');
export const iso = (year: number, month: number, day: number): string => `${year}-${pad(month + 1)}-${pad(day)}`;
export const parseIso = (value: string): {y: number; m: number; d: number} => {
  const [y, m, d] = value.split('-').map(Number);
  return {y, m: m - 1, d};
};
export const validIso = (value: string | null | undefined): value is string => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const {y, m, d} = parseIso(value);
  const date = new Date(Date.UTC(y, m, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m && date.getUTCDate() === d;
};
export const addDays = (value: string, days: number): string => {
  const {y, m, d} = parseIso(value);
  const date = new Date(Date.UTC(y, m, d + days));
  return iso(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
};
export const daysInMonth = (year: number, month: number): number => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
export const monthStart = (year: number, month: number): string => iso(year, month, 1);
export const monthEnd = (year: number, month: number): string => iso(year, month, daysInMonth(year, month));
export const weekday = (value: string): number => { const {y, m, d} = parseIso(value); return new Date(Date.UTC(y, m, d)).getUTCDay(); };

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTHS_SHORT = MONTHS.map(name => name.slice(0, 3));
export const dayLabel = (value: string): string => { const {m, d} = parseIso(value); return `${d} ${MONTHS_SHORT[m]}`; };
export const longDate = (value: string): string => { const {y, m, d} = parseIso(value); return `${WEEKDAYS[weekday(value)]} ${d} ${MONTHS[m]} ${y}`; };
