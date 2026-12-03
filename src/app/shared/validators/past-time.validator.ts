import {AbstractControl, ValidationErrors, ValidatorFn} from '@angular/forms';

const FIVE_MINUTES = 5 * 60 * 1000;

function asDate(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (typeof value === 'string' && value) return new Date(value);
  if (value && typeof value === 'object' && 'year' in value) {
    const v = value as {year: number; month: number; day: number};
    return new Date(v.year, v.month - 1, v.day);
  }
  return null;
}

/**
 * NCC's past-time validator: on a time control ("HH:mm"), flags a time earlier than now (rounded
 * up to five minutes) when the sibling date field is today. Other days always pass.
 * `dateFieldKey` names that sibling; NCC's default was 'scheduledStart'.
 */
export function pastTimeValidatorFactory(dateFieldKey = 'scheduledStart'): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value as string | null;
    if (!value) return null;
    const day = asDate(control.parent?.get(dateFieldKey)?.value) ?? new Date();
    const today = new Date();
    if (day.toDateString() !== today.toDateString()) return null;

    const [hh, mm] = String(value).split(':').map(Number);
    if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
    const selected = new Date(day);
    selected.setHours(hh, mm - (mm % 5), 0, 0);
    const now = Math.ceil(Date.now() / FIVE_MINUTES) * FIVE_MINUTES;
    return selected.getTime() < now ? {pastTime: true} : null;
  };
}

/** A date control that must not be before today. */
export const notPastDateValidator: ValidatorFn = control => {
  const d = asDate(control.value);
  if (!d) return null;
  const start = new Date(); start.setHours(0, 0, 0, 0);
  return d.getTime() < start.getTime() ? {pastDate: true} : null;
};
