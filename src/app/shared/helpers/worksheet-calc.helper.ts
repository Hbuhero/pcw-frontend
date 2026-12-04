/**
 * Pure work sheet arithmetic: the grid model, billing, the monthly report and the invoice.
 * No Angular here, so every rule is unit-testable and the screen, report and invoice
 * cannot disagree. The server stores marks; it does not price them.
 *
 * Billing rules (from the design reference):
 * - a line bills one machine a day at its agreed daily rate: full = 1 day, half = ½ day;
 * - an hourly day bills the entered hours (0–8) at daily rate ÷ 8;
 * - extra hours above 8 bill at the line's custom hourly price, else daily rate ÷ 8,
 *   unless the day has a specific total charge, which is charged once;
 * - breakdown and off-hire days are recorded but never billed;
 * - the lowbed bills the sum of its trips (trips × price per trip).
 */
import {
  BILLABLE, DayMark, SheetDraft, SheetLine, SheetTrip, SheetUnit, Worksheet,
  WEEKDAYS, addDays, dayLabel, daysInMonth, extraKey, iso, markKey, monthEnd, monthStart, parseIso, remarkKey, weekday,
} from '../../store/entities/worksheet/worksheet.model';

export interface Effective {
  marks: Map<string, {mark: DayMark; hours: number | null}>;
  extra: Map<string, {hours: number; dayPrice: number | null}>;
  rates: Map<string, number | null>;
  remarks: Map<string, string>;
}

/** The sheet as the person sees it: saved values with unsaved grid edits on top. */
export function effective(sheet: Worksheet, draft: SheetDraft): Effective {
  const marks = new Map(sheet.marks.map(row => [markKey(row.itemUid, row.equipmentUid, row.workDate), {mark: row.mark, hours: row.hours}]));
  for (const [key, value] of Object.entries(draft.marks)) {
    if (value.mark) marks.set(key, {mark: value.mark, hours: value.mark === 'HOURLY' ? value.hours : null}); else marks.delete(key);
  }
  const extra = new Map(sheet.extraHours.map(row => [extraKey(row.itemUid, row.workDate), {hours: row.hours, dayPrice: row.dayPrice}]));
  for (const [key, hours] of Object.entries(draft.extra)) {
    if (hours) extra.set(key, {hours, dayPrice: extra.get(key)?.dayPrice ?? null}); else extra.delete(key);
  }
  const rates = new Map(sheet.lines.map(line => [line.itemUid, draft.rates[line.itemUid] ?? line.dailyRate]));
  const remarks = new Map(sheet.remarks.map(row => [remarkKey(row.itemUid, row.workDate), row.text]));
  return {marks, extra, rates, remarks};
}

// ── Formatting ───────────────────────────────────────────────────────────────

export const money = (value: number): string => Math.round(value).toLocaleString('en-US');
export const rateText = (value: number): string => value.toLocaleString('en-US', {maximumFractionDigits: 2});
export const hoursText = (value: number): string => String(Math.round(value * 10) / 10);
export const daysText = (days: number): string => {
  if (days === 0) return '0';
  const whole = Math.floor(days);
  return (whole > 0 ? String(whole) : '') + (days % 1 ? '½' : '');
};
const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;
export const unitLabel = (unit: {name: string; code: string}): string => `${unit.name} (${unit.code})`;

// ── Shared rules ─────────────────────────────────────────────────────────────

export function isOffHire(sheet: Worksheet, itemUid: string, date: string): boolean {
  return sheet.offHires.some(row => row.itemUid === itemUid && row.startDate <= date && (!row.endDate || date <= row.endDate));
}
export const afterRental = (sheet: Worksheet, date: string): boolean => !!sheet.endedOn && date > sheet.endedOn;
export const unitStarted = (unit: SheetUnit, date: string): boolean => unit.startDate <= date;
export const extraHourRate = (line: SheetLine, rate: number): number => line.extraHourRate ?? rate / 8;
export const validHourly = (hours: number | null | undefined): number =>
  hours != null && Number.isFinite(hours) && hours > 0 && hours <= 8 ? hours : 0;

export function offHireLabel(row: {startDate: string; endDate: string | null}): string {
  if (!row.endDate) return `Off hire from ${dayLabel(row.startDate)}`;
  if (row.startDate === row.endDate) return `Off hire ${dayLabel(row.startDate)}`;
  const from = parseIso(row.startDate), to = parseIso(row.endDate);
  return from.y === to.y && from.m === to.m
    ? `Off hire ${from.d}–${dayLabel(row.endDate)}`
    : `Off hire ${dayLabel(row.startDate)} – ${dayLabel(row.endDate)}`;
}

export function tripDescription(trip: SheetTrip, withPrices: boolean): string {
  const text = `${trip.equipmentName} (${trip.equipmentCode}) moved from ${trip.origin} to ${trip.destination} in ${plural(trip.tripCount, 'trip')}`;
  return withPrices ? `${text} at TZS ${money(trip.pricePerTrip)} per trip (total TZS ${money(trip.total)})` : text;
}

/** The site a machine was at on a date: its latest move on or before that day. */
export function siteAt(sheet: Worksheet, itemUid: string, equipmentUid: string, date: string): string {
  return sheet.siteMoves
    .filter(row => row.itemUid === itemUid && row.equipmentUid === equipmentUid && row.movedOn <= date)
    .sort((a, b) => a.movedOn.localeCompare(b.movedOn)).at(-1)?.siteName || '';
}

// ── Billing for any date range (invoice) ────────────────────────────────────

export interface LineCharge {
  days: number; hourlyHours: number; extraHours: number; amount: number;
  daysAmount: number; hourlyAmount: number; flatExtraHours: number; flatExtraAmount: number;
  specific: Array<{date: string; hours: number; amount: number}>; offDays: number;
}

export function lineCharge(sheet: Worksheet, eff: Effective, line: SheetLine, from: string, to: string): LineCharge {
  const rate = eff.rates.get(line.itemUid) ?? 0;
  const result: LineCharge = {days: 0, hourlyHours: 0, extraHours: 0, amount: 0, daysAmount: 0, hourlyAmount: 0,
    flatExtraHours: 0, flatExtraAmount: 0, specific: [], offDays: 0};
  for (let date = from; date <= to; date = addDays(date, 1)) {
    if (isOffHire(sheet, line.itemUid, date)) { result.offDays++; continue; }
    if (afterRental(sheet, date)) continue;
    // One machine bills a day: the first column with a billable mark.
    let billed: {mark: DayMark; hours: number | null} | null = null;
    for (const unit of line.units) {
      if (!unitStarted(unit, date)) continue;
      const value = eff.marks.get(markKey(line.itemUid, unit.equipmentUid, date));
      if (value && BILLABLE.has(value.mark)) { billed = value; break; }
    }
    if (billed?.mark === 'FULL') result.days += 1;
    if (billed?.mark === 'HALF') result.days += 0.5;
    if (billed?.mark === 'HOURLY') { result.hourlyHours += validHourly(billed.hours); continue; }
    if (!line.units.some(unit => unitStarted(unit, date))) continue;
    const extra = eff.extra.get(extraKey(line.itemUid, date));
    if (!extra || extra.hours <= 0) continue;
    result.extraHours += extra.hours;
    if (extra.dayPrice != null) result.specific.push({date, hours: extra.hours, amount: extra.dayPrice});
    else { result.flatExtraHours += extra.hours; result.flatExtraAmount += extra.hours * extraHourRate(line, rate); }
  }
  result.daysAmount = result.days * rate;
  result.hourlyAmount = result.hourlyHours * rate / 8;
  result.amount = result.daysAmount + result.hourlyAmount + result.flatExtraAmount + result.specific.reduce((sum, row) => sum + row.amount, 0);
  return result;
}

export const tripsBetween = (sheet: Worksheet, from: string, to: string): SheetTrip[] =>
  sheet.trips.filter(trip => trip.tripDate >= from && trip.tripDate <= to).sort((a, b) => a.tripDate.localeCompare(b.tripDate));
export const tripCount = (trips: SheetTrip[]): number => trips.reduce((sum, trip) => sum + trip.tripCount, 0);
export const tripAmount = (trips: SheetTrip[]): number => trips.reduce((sum, trip) => sum + trip.total, 0);

export function quantityLabel(charge: LineCharge): string {
  return `${daysText(charge.days)} ${charge.days === 1 ? 'day' : 'days'}`
    + (charge.hourlyHours ? ` + ${hoursText(charge.hourlyHours)} h` : '')
    + (charge.extraHours ? ` + ${hoursText(charge.extraHours)} extra h` : '');
}

export interface InvoiceLine { name: string; quantity: string; amount: number; }
export function invoice(sheet: Worksheet, eff: Effective, from: string, to: string): {lines: InvoiceLine[]; subtotal: number} {
  const lines: InvoiceLine[] = sheet.lines.map(line => {
    const charge = lineCharge(sheet, eff, line, from, to);
    return {name: unitLabel(line), quantity: quantityLabel(charge), amount: charge.amount};
  });
  const trips = tripsBetween(sheet, from, to);
  lines.push({name: 'Lowbed · transport', quantity: plural(tripCount(trips), 'trip'), amount: tripAmount(trips)});
  return {lines, subtotal: lines.reduce((sum, line) => sum + line.amount, 0)};
}

// ── The month grid ──────────────────────────────────────────────────────────

export type ColumnKind = 'unit' | 'ext' | 'trip' | 'tripRemark';
export interface SheetColumn {
  key: string; kind: ColumnKind; line: SheetLine | null; unit: SheetUnit | null; index: number; groupStart: boolean;
}
export type CellKind = 'mark' | 'before' | 'off' | 'ended' | 'ext' | 'extHourly' | 'trip' | 'tripRemark';
export interface GridCell {
  key: string; kind: CellKind; column: SheetColumn; date: string; aria: string;
  mark: DayMark | null; hours: number | null; showNote: boolean; hasNote: boolean; siteMove: string;
  extHours: number | null; specific: boolean; offText: string;
  trips: number; tripPrices: string; remarks: string[];
}
export interface GridRow { date: string; label: string; sunday: boolean; cells: GridCell[]; }
export interface ColumnFoot { primary: string; secondary: string; }
export interface LineSummary {
  line: SheetLine; span: number; rate: number | null; amount: number; billed: string;
  breakdown: Array<{label: string; amount: string}>; offDays: number; openOffHire: boolean;
}
export interface MonthModel {
  from: string; to: string; columns: SheetColumn[]; rows: GridRow[]; feet: ColumnFoot[];
  summaries: LineSummary[]; transport: {trips: SheetTrip[]; count: number; amount: number};
  subtotal: number; vat: number; grand: number;
  remarkLog: Array<{date: string; line: string; hours: string; text: string}>;
}

export function sheetColumns(sheet: Worksheet): SheetColumn[] {
  const columns: SheetColumn[] = [];
  for (const line of sheet.lines) {
    line.units.forEach((unit, index) => columns.push({key: `${line.itemUid}|${unit.equipmentUid}`, kind: 'unit', line, unit, index, groupStart: index === 0}));
    columns.push({key: `${line.itemUid}|ext`, kind: 'ext', line, unit: null, index: line.units.length, groupStart: false});
  }
  columns.push({key: 'trip', kind: 'trip', line: null, unit: null, index: 0, groupStart: true});
  columns.push({key: 'trip-remarks', kind: 'tripRemark', line: null, unit: null, index: 1, groupStart: false});
  return columns;
}

const blankCell = (column: SheetColumn, date: string, kind: CellKind, aria: string): GridCell => ({
  key: `${column.key}|${date}`, kind, column, date, aria, mark: null, hours: null, showNote: false, hasNote: false, siteMove: '',
  extHours: null, specific: false, offText: '', trips: 0, tripPrices: '', remarks: [],
});

export function monthModel(sheet: Worksheet, eff: Effective, year: number, month: number): MonthModel {
  const from = monthStart(year, month), to = monthEnd(year, month);
  const columns = sheetColumns(sheet);
  const trips = tripsBetween(sheet, from, to);
  const unitTotals = new Map<string, {full: number; half: number; broke: number; hours: number}>();
  const extTotals = new Map<string, number>();
  columns.forEach(column => { if (column.kind === 'unit') unitTotals.set(column.key, {full: 0, half: 0, broke: 0, hours: 0}); });

  const rows: GridRow[] = [];
  for (let day = 1; day <= daysInMonth(year, month); day++) {
    const date = iso(year, month, day);
    if (date < sheet.startDate) continue; // The calendar starts on the rental's start date.
    const label = `${WEEKDAYS[weekday(date)]} ${day}`;
    const cells = columns.map(column => cellFor(sheet, eff, column, date, label, trips, unitTotals, extTotals));
    rows.push({date, label, sunday: weekday(date) === 0, cells});
  }

  const feet: ColumnFoot[] = columns.map(column => {
    if (column.kind === 'trip') return {primary: plural(tripCount(trips), 'trip'), secondary: ''};
    if (column.kind === 'tripRemark') return {primary: '', secondary: ''};
    if (column.kind === 'ext') return {primary: `${hoursText(extTotals.get(column.line!.itemUid) || 0)} h`, secondary: ''};
    const total = unitTotals.get(column.key)!;
    return {
      primary: `${daysText(total.full + total.half * 0.5)} days${total.hours > 0 ? ` + ${hoursText(total.hours)} h` : ''}`,
      secondary: total.broke ? plural(total.broke, 'breakdown day') : '',
    };
  });

  const summaries: LineSummary[] = sheet.lines.map(line => {
    const rate = eff.rates.get(line.itemUid) ?? null;
    const charge = lineCharge(sheet, eff, line, from, to);
    const breakdown = [{label: `${daysText(charge.days)} ${charge.days === 1 ? 'day' : 'days'} × ${rate === null ? 'no rate' : 'TZS ' + money(rate)}`, amount: 'TZS ' + money(charge.daysAmount)}];
    if (charge.hourlyHours > 0) breakdown.push({label: `${hoursText(charge.hourlyHours)} work h × TZS ${rateText((rate || 0) / 8)}`, amount: 'TZS ' + money(charge.hourlyAmount)});
    if (charge.flatExtraHours > 0) breakdown.push({label: `${hoursText(charge.flatExtraHours)} extra h × TZS ${rateText(extraHourRate(line, rate || 0))}/h`, amount: 'TZS ' + money(charge.flatExtraAmount)});
    charge.specific.forEach(row => breakdown.push({label: `${hoursText(row.hours)} extra h · ${dayLabel(row.date)} (specific)`, amount: 'TZS ' + money(row.amount)}));
    return {
      line, span: line.units.length + 1, rate, amount: charge.amount, billed: quantityLabel(charge), breakdown,
      offDays: charge.offDays, openOffHire: sheet.offHires.some(row => row.itemUid === line.itemUid && !row.endDate),
    };
  });

  const transport = {trips, count: tripCount(trips), amount: tripAmount(trips)};
  const subtotal = summaries.reduce((sum, row) => sum + row.amount, 0) + transport.amount;
  const vat = subtotal * sheet.vatPercent / 100;

  const remarkLog: MonthModel['remarkLog'] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    for (const line of sheet.lines) {
      const text = eff.remarks.get(remarkKey(line.itemUid, date));
      if (!text) continue;
      const hours = eff.extra.get(extraKey(line.itemUid, date))?.hours || 0;
      remarkLog.push({date: dayLabel(date), line: unitLabel(line), hours: hours ? `${hoursText(hours)} h` : '–', text});
    }
    const transportText = eff.remarks.get(remarkKey(null, date));
    if (transportText) remarkLog.push({date: dayLabel(date), line: 'Lowbed', hours: '–', text: transportText});
  }
  return {from, to, columns, rows, feet, summaries, transport, subtotal, vat, grand: subtotal + vat, remarkLog};
}

function cellFor(
  sheet: Worksheet, eff: Effective, column: SheetColumn, date: string, label: string, trips: SheetTrip[],
  unitTotals: Map<string, {full: number; half: number; broke: number; hours: number}>, extTotals: Map<string, number>,
): GridCell {
  if (column.kind === 'trip') {
    const today = trips.filter(trip => trip.tripDate === date);
    const count = tripCount(today);
    const cell = blankCell(column, date, 'trip', `Lowbed, ${label}: ${count ? plural(count, 'trip') + '. Log another trip' : 'no trips. Log a trip'}`);
    cell.trips = count;
    cell.tripPrices = [...new Set(today.map(trip => `TZS ${money(trip.pricePerTrip)}/trip`))].join(' · ');
    return cell;
  }
  if (column.kind === 'tripRemark') {
    const remark = eff.remarks.get(remarkKey(null, date));
    const cell = blankCell(column, date, 'tripRemark', `${remark ? 'Edit' : 'Add'} lowbed remark for ${label}`);
    cell.remarks = [...trips.filter(trip => trip.tripDate === date).map(trip => tripDescription(trip, true)), ...(remark ? [remark] : [])];
    cell.hasNote = !!remark; cell.showNote = true;
    return cell;
  }
  const line = column.line!;
  if (isOffHire(sheet, line.itemUid, date)) {
    const cell = blankCell(column, date, 'off', `${line.name}, ${label}: off hire`);
    cell.offText = column.groupStart ? 'Off hire' : '';
    return cell;
  }
  if (afterRental(sheet, date)) return blankCell(column, date, 'ended', `${line.name}, ${label}: after the rental ended`);

  if (column.kind === 'ext') {
    const hourly = line.units.some(unit => eff.marks.get(markKey(line.itemUid, unit.equipmentUid, date))?.mark === 'HOURLY');
    if (hourly) return blankCell(column, date, 'extHourly', `Extra hours unavailable for ${line.name}, ${label}: hourly work is selected`);
    if (!line.units.some(unit => unitStarted(unit, date))) return blankCell(column, date, 'before', `Extra hours for ${line.name}, ${label}: before start date`);
    const extra = eff.extra.get(extraKey(line.itemUid, date));
    extTotals.set(line.itemUid, (extTotals.get(line.itemUid) || 0) + (extra?.hours || 0));
    const cell = blankCell(column, date, 'ext', `Extra hours above 8 for ${line.name}, ${label}${extra?.dayPrice != null ? '. Specific total charge set.' : ''}. Double-click or press Alt+Enter to set this day's price`);
    cell.extHours = extra?.hours ?? null;
    cell.specific = extra?.dayPrice != null;
    return cell;
  }

  const unit = column.unit!;
  if (!unitStarted(unit, date)) return blankCell(column, date, 'before', `${unitLabel(unit)}, ${label}: before start date`);
  const value = eff.marks.get(markKey(line.itemUid, unit.equipmentUid, date)) || null;
  const total = unitTotals.get(column.key)!;
  if (value?.mark === 'FULL') total.full++;
  if (value?.mark === 'HALF') total.half++;
  if (value?.mark === 'BREAKDOWN') total.broke++;
  if (value?.mark === 'HOURLY') total.hours += validHourly(value.hours);
  const note = eff.remarks.get(remarkKey(line.itemUid, date));
  const anyMarked = line.units.some(other => eff.marks.has(markKey(line.itemUid, other.equipmentUid, date)));
  const move = sheet.siteMoves.find(row => row.itemUid === line.itemUid && row.equipmentUid === unit.equipmentUid && row.movedOn === date);
  const cell = blankCell(column, date, 'mark', `${unitLabel(unit)}, ${label}: ${markName(value?.mark ?? null)}`);
  cell.mark = value?.mark ?? null;
  cell.hours = value?.hours ?? null;
  cell.hasNote = !!note;
  cell.showNote = !!value || (column.groupStart && !!note && !anyMarked);
  cell.siteMove = move?.siteName || '';
  return cell;
}

export function markName(mark: DayMark | null): string {
  return mark === 'FULL' ? 'full day' : mark === 'HALF' ? 'half day' : mark === 'BREAKDOWN' ? 'breakdown' : mark === 'HOURLY' ? 'hourly work' : 'not worked';
}

// ── The printable monthly report ────────────────────────────────────────────

export interface ReportCell { mark: string; tone: 'ink' | 'green' | 'red' | 'muted'; ext: string; rep: string; site: boolean; }
export interface ReportRow { label: string; sunday: boolean; cells: ReportCell[]; trips: string; remarks: string[]; }
export interface ReportEvent { equipment: string; type: 'Replacement' | 'Site move' | 'Off hire' | 'Remark'; note: string; }
export interface ReportModel {
  columns: Array<{name: string; code: string}>; rows: ReportRow[];
  billed: string[]; amounts: string[]; tripsBilled: string; tripsAmount: string; subtotal: number;
  eventDays: Array<{date: string; events: ReportEvent[]}>;
}

export function reportModel(sheet: Worksheet, eff: Effective, year: number, month: number, withPrices: boolean): ReportModel {
  const from = monthStart(year, month), to = monthEnd(year, month);
  const trips = tripsBetween(sheet, from, to);
  const rows: ReportRow[] = [];
  for (let date = from < sheet.startDate ? sheet.startDate : from; date <= to; date = addDays(date, 1)) {
    const cells = sheet.lines.map((line): ReportCell => {
      const cell: ReportCell = {mark: '', tone: 'ink', ext: '', rep: '', site: false};
      if (isOffHire(sheet, line.itemUid, date)) return {...cell, mark: '–', tone: 'muted'};
      let billedIndex = -1, billed: {mark: DayMark; hours: number | null} | null = null, broke = false;
      line.units.forEach((unit, index) => {
        const value = eff.marks.get(markKey(line.itemUid, unit.equipmentUid, date));
        if (sheet.siteMoves.some(row => row.itemUid === line.itemUid && row.equipmentUid === unit.equipmentUid && row.movedOn === date)) cell.site = true;
        if (value && BILLABLE.has(value.mark) && billedIndex < 0) { billedIndex = index; billed = value; }
        if (value?.mark === 'BREAKDOWN') broke = true;
      });
      const mark = billed as {mark: DayMark; hours: number | null} | null;
      if (mark) {
        cell.mark = mark.mark === 'FULL' ? '✓' : mark.mark === 'HALF' ? '½' : (validHourly(mark.hours) ? hoursText(validHourly(mark.hours)) : '') + 'h';
        if (mark.mark === 'HOURLY') cell.tone = 'green';
        if (billedIndex > 0) cell.rep = `R${billedIndex}`;
      } else if (broke) { cell.mark = 'B'; cell.tone = 'red'; }
      const extra = eff.extra.get(extraKey(line.itemUid, date));
      if (extra?.hours) cell.ext = hoursText(extra.hours);
      return cell;
    });
    const dayTrips = trips.filter(trip => trip.tripDate === date);
    const transportRemark = eff.remarks.get(remarkKey(null, date));
    rows.push({
      label: `${WEEKDAYS[weekday(date)]} ${parseIso(date).d}`, sunday: weekday(date) === 0, cells,
      trips: tripCount(dayTrips) ? String(tripCount(dayTrips)) : '',
      remarks: [...dayTrips.map(trip => tripDescription(trip, withPrices)), ...(transportRemark ? [transportRemark] : [])],
    });
  }

  const charges = sheet.lines.map(line => lineCharge(sheet, eff, line, from, to));
  const order: Record<ReportEvent['type'], number> = {Replacement: 0, 'Site move': 1, 'Off hire': 2, Remark: 3};
  const events: Array<ReportEvent & {at: string}> = [];
  const inMonth = (date: string) => date >= from && date <= to;
  for (const line of sheet.lines) {
    line.units.forEach((unit, index) => {
      if (index === 0 || !inMonth(unit.startDate)) return;
      events.push({at: unit.startDate, equipment: line.name, type: 'Replacement',
        note: `${unitLabel(line.units[index - 1])} replaced by ${unitLabel(unit)} (R${index})`});
    });
    for (const off of sheet.offHires.filter(row => row.itemUid === line.itemUid)) {
      const lastDay = addDays(off.startDate, -1);
      if (!inMonth(lastDay) && !(off.endDate && inMonth(off.endDate))) continue;
      events.push({at: inMonth(lastDay) ? lastDay : off.startDate, equipment: line.name, type: 'Off hire',
        note: `Returned by customer after ${dayLabel(lastDay)}${off.endDate ? `; back on site ${dayLabel(addDays(off.endDate, 1))}` : '; not back yet'}`});
    }
    for (const move of sheet.siteMoves.filter(row => row.itemUid === line.itemUid && inMonth(row.movedOn))) {
      const unit = line.units.find(row => row.equipmentUid === move.equipmentUid);
      events.push({at: move.movedOn, equipment: unit ? unitLabel(unit) : line.name, type: 'Site move', note: `Moved to ${move.siteName}`});
    }
  }
  for (const remark of sheet.remarks.filter(row => inMonth(row.workDate))) {
    const line = sheet.lines.find(row => row.itemUid === remark.itemUid);
    events.push({at: remark.workDate, equipment: line ? line.name : 'Lowbed', type: 'Remark', note: remark.text});
  }
  events.sort((a, b) => a.at.localeCompare(b.at) || order[a.type] - order[b.type]);
  const eventDays: ReportModel['eventDays'] = [];
  for (const event of events) {
    const date = dayLabel(event.at);
    const last = eventDays.at(-1);
    if (last?.date === date) last.events.push(event); else eventDays.push({date, events: [event]});
  }

  return {
    columns: sheet.lines.map(line => ({name: line.name, code: line.code})), rows,
    billed: charges.map(quantityLabel), amounts: charges.map(charge => money(charge.amount)),
    tripsBilled: plural(tripCount(trips), 'trip'), tripsAmount: money(tripAmount(trips)), eventDays,
    subtotal: charges.reduce((sum, charge) => sum + charge.amount, 0) + tripAmount(trips),
  };
}
