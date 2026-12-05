import {AbstractControl, ValidationErrors, ValidatorFn, Validators} from '@angular/forms';

/*
 * Ported from NCC (shared/validators/input-validators.ts) under the same names, with its bugs fixed:
 *  - emailValidator: '\.' inside a string literal is just '.', so "a@bxcom" passed. Escaped now.
 *  - ipAddressValidator / tinNumberValidator: the regex was wrapped in slashes inside a string,
 *    or double-escaped inside a literal, so neither ever matched anything.
 *  - onlyTextInputValidator: ',-s' in the class was a range from ',' to 's' (most punctuation).
 *  - passwordMatchValidator: cleared every error on the confirm field, including `required`.
 * String patterns are for Validators.pattern(), which anchors them with ^…$.
 */
export const onlyTextInputValidator = '[a-zA-Z.,][a-zA-Z0-9.,\\- ]*';
export const onlyNumberInputValidator = '[0-9]+';
export const domainNameValidator = '((ftp|http|https):\\/\\/)?(www\\.)?[a-zA-Z0-9_-]+(\\.[a-zA-Z0-9_-]+)*\\.[a-zA-Z]{2,}(\\/[^\\s]*)?';
/** Tanzanian mobile: 255XXXXXXXXX or 0XXXXXXXXX. */
export const phoneNumberValidator = '(255|0)([0-9]{9})';
/** The nine digits after a fixed +255 prefix; the first digit is 6 or 7 (mobile ranges). */
export const phoneNumberValidatorWithPrefix = '[67][0-9]{8}';
export const emailValidator = '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}';
export const ipAddressValidator = '((25[0-5]|2[0-4][0-9]|1?[0-9]?[0-9])\\.){3}(25[0-5]|2[0-4][0-9]|1?[0-9]?[0-9])';
export const tinNumberValidator = /^\d{3}-\d{3}-\d{3}$/;
/** A person's name as the backend accepts it: letters in words joined by spaces, hyphens, apostrophes or dots. */
export const personNameValidator = /^[\p{L}\p{M}]+\.?(?:[ '-][\p{L}\p{M}]+\.?)*$/u;
/** TRA VAT registration number: 40-012345-A. */
export const vrnNumberValidator = /^\d{2}-\d{6}-[A-Z]$/;
/** Same rule the backend enforces: 8+ characters with upper, lower, digit and a symbol. */
export const passwordValidator = /(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9])(?=.{8,})/;
export const GOOGLE_MAPS_URL_REGEX =
  /^https?:\/\/(?:www\.)?(?:google\.[^/]+\/maps|maps\.google\.[^/]+|maps\.app\.goo\.gl|goo\.gl\/maps)\/?[^\s]*$/i;
export const LDAP_URL_PATTERN = /^(ldap|ldaps):\/\/[^\s\/:]+(?::\d+)?(\/.*)?$/i;

/**
 * Group validator: confirm must equal password. The error is set on the confirm field (so its
 * <mat-error> shows it) and merged with that field's other errors instead of replacing them.
 */
export function passwordMatchValidator(passwordField: string, confirmPasswordField: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const confirm = group.get(confirmPasswordField);
    if (!confirm) return null;
    const password = group.get(passwordField)?.value;
    const mismatch = !!password && !!confirm.value && password !== confirm.value;
    const {passwordMismatch: _had, ...others} = confirm.errors ?? {};
    const next = mismatch ? {...others, passwordMismatch: true} : others;
    const changed = mismatch !== !!_had;
    if (changed) confirm.setErrors(Object.keys(next).length ? next : null);
    return mismatch ? {passwordMismatch: true} : null;
  };
}

/**
 * The same rules as ready-made ValidatorFns, so forms read as intent:
 * `email: ['', [Validators.required, AppValidators.email]]`.
 * Each returns a named error key that `validationMessage()` turns into text.
 */
export class AppValidators {
  static readonly email: ValidatorFn = c => AppValidators.match(c, new RegExp(`^${emailValidator}$`), 'email');
  static readonly phone: ValidatorFn = c => AppValidators.match(c, new RegExp(`^${phoneNumberValidator}$`), 'phone', v => v.replace(/[\s+-]/g, ''));
  static readonly password: ValidatorFn = c => AppValidators.match(c, passwordValidator, 'passwordStrength');
  static readonly tin: ValidatorFn = c => AppValidators.match(c, tinNumberValidator, 'tin');
  static readonly vrn: ValidatorFn = c => AppValidators.match(c, vrnNumberValidator, 'vrn');
  static readonly personName: ValidatorFn = c => AppValidators.match(c, personNameValidator, 'personName');
  static readonly ipAddress: ValidatorFn = c => AppValidators.match(c, new RegExp(`^${ipAddressValidator}$`), 'ipAddress');
  static readonly domain: ValidatorFn = c => AppValidators.match(c, new RegExp(`^${domainNameValidator}$`), 'domain');
  static readonly ldapUrl: ValidatorFn = c => AppValidators.match(c, LDAP_URL_PATTERN, 'ldapUrl');
  static readonly mapsUrl: ValidatorFn = c => AppValidators.match(c, GOOGLE_MAPS_URL_REGEX, 'mapsUrl');
  static readonly onlyText: ValidatorFn = c => AppValidators.match(c, new RegExp(`^${onlyTextInputValidator}$`), 'onlyText');
  static readonly digits: ValidatorFn = c => AppValidators.match(c, new RegExp(`^${onlyNumberInputValidator}$`), 'digits');

  /** Rejects values that are only whitespace; Validators.required lets "   " through. */
  static readonly notBlank: ValidatorFn = c =>
    typeof c.value === 'string' && c.value.length > 0 && !c.value.trim() ? {required: true} : null;

  /** required + notBlank in one, for text inputs. */
  static readonly requiredText: ValidatorFn = Validators.compose([Validators.required, AppValidators.notBlank])!;

  /**
   * A one-off rule whose error carries its own wording: `AppValidators.rule('workflowKey', v => KEY.test(v), 'Use lower-case…')`.
   * Empty values pass; the fieldError pipe shows the message as written.
   */
  static rule(name: string, test: (value: string) => boolean, message: string): ValidatorFn {
    return c => {
      const value = String(c.value ?? '').trim();
      return !value || test(value) ? null : {[name]: message};
    };
  }

  static passwordMatch(passwordField = 'password', confirmField = 'confirmPassword'): ValidatorFn {
    return passwordMatchValidator(passwordField, confirmField);
  }

  /** Group validator: `endField` must not be earlier than `startField` (dates or ISO strings). */
  static dateOrder(startField: string, endField: string): ValidatorFn {
    return group => {
      const a = group.get(startField)?.value, b = group.get(endField)?.value;
      if (!a || !b) return null;
      return new Date(b).getTime() < new Date(a).getTime() ? {dateOrder: true} : null;
    };
  }

  private static match(c: AbstractControl, re: RegExp, key: string, clean: (v: string) => string = v => v.trim()): ValidationErrors | null {
    const v = c.value;
    if (v === null || v === undefined || v === '') return null;
    return re.test(clean(String(v))) ? null : {[key]: true};
  }
}
