/** A date-only filter (Dar es Salaam business day) as the DateTime bounds the audit filters take. */
export function dayRange(from: string, to: string): {dateFrom?: string; dateTo?: string} {
  return {
    ...(from ? {dateFrom: `${from}T00:00:00+03:00`} : {}),
    ...(to ? {dateTo: `${to}T23:59:59+03:00`} : {}),
  };
}
