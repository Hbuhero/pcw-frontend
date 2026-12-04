export const NO_ACCESS_MESSAGE = "You don't have permission to access this module.";
const LOAD_FAILED_MESSAGE = 'Failed to fetch data.';

export function tableLoadErrorMessage(error: unknown): string {
  const text = String((error as any)?.message ?? error ?? '');
  return /access denied|forbidden|unauthori[sz]ed/i.test(text) ? NO_ACCESS_MESSAGE : LOAD_FAILED_MESSAGE;
}
