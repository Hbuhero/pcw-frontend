import {AbstractControl} from '@angular/forms';

/**
 * Focus the first field Material marks invalid (matInput, mat-select and friends set
 * aria-invalid once the control is touched). Waits a frame so the touched state has rendered.
 */
export function focusFirstInvalid(form: HTMLElement): void {
  requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid=true]:not(:disabled), .mat-mdc-form-field-invalid input')?.focus());
}

/**
 * The submit guard every form starts with: show every error, move focus to the first one, and
 * say whether to carry on. `if (!readyToSubmit(this.form, host)) return;`
 */
export function readyToSubmit(control: AbstractControl, form?: HTMLElement | null): boolean {
  if (control.valid) return true;
  control.markAllAsTouched();
  if (form) focusFirstInvalid(form);
  return false;
}

/** Trim every string value one level deep, for sending a form to the API. */
export function trimmed<T extends Record<string, unknown>>(value: T): T {
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])) as T;
}
