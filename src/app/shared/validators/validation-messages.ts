import {AbstractControl, ValidationErrors} from '@angular/forms';

type Message = string | ((error: any) => string);

/**
 * One wording for every validator in the app, so forms don't each spell out "is required".
 * Keys are the error names Angular's Validators and AppValidators produce.
 */
export const VALIDATION_MESSAGES: Record<string, Message> = {
  required: 'This field is required',
  requiredTrue: 'Please tick this box to continue',
  email: 'Enter a valid email address',
  phone: 'Enter a phone number like 0712345678 or 255712345678',
  passwordStrength: 'Use 8+ characters with upper and lower case, a number and a symbol',
  passwordMismatch: "Passwords don't match",
  minlength: (e: {requiredLength: number}) => `Use at least ${e.requiredLength} characters`,
  maxlength: (e: {requiredLength: number}) => `Use at most ${e.requiredLength} characters`,
  min: (e: {min: number}) => `Must be ${e.min} or more`,
  max: (e: {max: number}) => `Must be ${e.max} or less`,
  number: 'Enter a number',
  integer: 'Enter a whole number',
  decimals: (e: {max: number}) => `Use at most ${e.max} decimal place${e.max === 1 ? '' : 's'}`,
  pattern: 'The format is not valid',
  tin: 'Enter the TIN as 123-456-789',
  vrn: 'Enter the VRN as 40-012345-A',
  personName: 'Use letters, spaces, hyphens or apostrophes',
  ipAddress: 'Enter a valid IP address',
  domain: 'Enter a valid web address',
  ldapUrl: 'Enter an address starting with ldap:// or ldaps://',
  mapsUrl: 'Paste a Google Maps link',
  onlyText: 'Use letters, numbers and basic punctuation',
  digits: 'Use digits only',
  pastTime: 'Choose a time later than now',
  pastDate: 'Choose today or a later date',
  dateOrder: 'The end must not be before the start',
  matDatepickerParse: 'Enter a valid date',
  matDatepickerMin: 'The date is too early',
  matDatepickerMax: 'The date is too late',
  /** Set by forms from a server answer: `control.setErrors({server: 'Email already in use'})`. */
  server: (e: string) => e,
};

/** Text for the first error on a set of errors, or '' when there is none. */
export function messageFor(errors: ValidationErrors | null | undefined): string {
  if (!errors) return '';
  const [key, value] = Object.entries(errors)[0] ?? [];
  if (!key) return '';
  const m = VALIDATION_MESSAGES[key];
  if (typeof m === 'function') return m(value);
  if (m) return m;
  return typeof value === 'string' ? value : 'This value is not valid';
}

/** Text for a control's first error; empty until the person has touched it or tried to submit. */
export function validationMessage(control: AbstractControl | null | undefined, always = false): string {
  if (!control || control.valid) return '';
  if (!always && !control.touched && !control.dirty) return '';
  return messageFor(control.errors);
}
