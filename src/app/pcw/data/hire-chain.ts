import {RentalItemHire, RentalPreviewItem} from '../../store/entities/rental/rental.model';

/** One machine's turn on a rental item, with the machine it took over from. */
export interface HireLink extends RentalItemHire {previous: RentalItemHire | null; current: boolean;}

/**
 * The machines that worked an item, in hire order. On a handover day the old and the new
 * hire both cover the date; the later start is the one working, so it is the current one.
 */
export function hireChain(item: RentalPreviewItem, date: string): HireLink[] {
  const periods = [...(item.hirePeriods || [])].sort((a, b) => a.startDate.localeCompare(b.startDate) || a.uid.localeCompare(b.uid));
  const covering = periods.filter(row => row.startDate <= date && (!row.endDate || date <= row.endDate));
  const started = periods.filter(row => row.startDate <= date);
  const current = covering[covering.length - 1] || started[started.length - 1] || periods[0];
  return periods.map((row, index) => ({...row, previous: periods[index - 1] || null, current: row === current}));
}

/** The machine working the item on that date, or the item's own machine before any hire is known. */
export function currentHire(item: RentalPreviewItem, date: string): {uid: string; code: string; name: string; replaced: boolean; replacements: number} {
  const chain = hireChain(item, date);
  const current = chain.find(row => row.current);
  const replacements = chain.filter(row => row.previous).length;
  return current
    ? {uid: current.equipmentUid, code: current.equipmentCode, name: current.equipmentName, replaced: current.equipmentUid !== item.equipmentUid, replacements}
    : {uid: item.equipmentUid, code: item.equipmentCode, name: item.equipmentName, replaced: false, replacements};
}
