/** Business dates follow the backend's Africa/Dar_es_Salaam timezone. */
export const darDate = (offset = 0): string => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone:'Africa/Dar_es_Salaam', year:'numeric', month:'2-digit', day:'2-digit',
  }).formatToParts(new Date(Date.now() + offset * 86400000));
  const part = (name:string) => parts.find(value=>value.type===name)?.value || '';
  return `${part('year')}-${part('month')}-${part('day')}`;
};

export const darTime = (): string => new Intl.DateTimeFormat('en-GB', {
  timeZone:'Africa/Dar_es_Salaam', hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23',
}).format(new Date());

export const searchDto = (page = 1, size = 15, sortBy = 'createdAt') => ({
  pageableParam:{pageNumber:page, itemsPerPage:size, sortBy, sortDirection:'DESC'},
});

/** Preserve entered seconds; accept the browser's minute-only time input too. */
export const businessTimestamp = (date:string,time:string):string =>
  `${date}T${time.length===5?time+':00':time}+03:00`;


/** Match half-open assignment intervals against a Dar es Salaam business day. */
export function assignmentCoversDate(assignment:{effectiveFrom:string;effectiveUntil:string|null}, date:string):boolean {
  const start=Date.parse(businessTimestamp(date,'00:00'));
  const end=start+86400000;
  return Date.parse(assignment.effectiveFrom)<end && (!assignment.effectiveUntil || Date.parse(assignment.effectiveUntil)>start);
}

/** A date picker's value (a local Date) or an ISO string as the calendar day `YYYY-MM-DD`; '' when empty. */
export function calendarDay(value: unknown): string {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return '';
    const pad = (part: number) => String(part).padStart(2, '0');
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
  }
  return typeof value === 'string' ? value.slice(0, 10) : '';
}

/** `YYYY-MM-DD` as a local Date for a date picker's min/max; undefined when empty. */
export function pickerDate(day: string | null | undefined): Date | undefined {
  const [year, month, date] = (day || '').split('-').map(Number);
  return year && month && date ? new Date(year, month - 1, date) : undefined;
}
