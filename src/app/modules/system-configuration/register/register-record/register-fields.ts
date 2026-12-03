import {ValidatorFn, Validators} from '@angular/forms';
import {RegisterField, RegisterKey} from '../../../../shared/domain/registers';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {numberValidator} from '../../../../shared/validators/number.validator';

/** A check whose error value is its own message (messageFor shows a string value as written). */
const rule = (name: string, test: (value: string) => boolean, message: string): ValidatorFn => control => {
  const value = String(control.value ?? '').trim();
  return !value || test(value) ? null : {[name]: message};
};
const CURRENCY_CODE = /^[A-Z]{3}$/;

/** The validators a register field needs: its required flag, its kind, and the per-field business rules. */
export function registerFieldValidators(register: RegisterKey, field: RegisterField): ValidatorFn[] {
  const list: ValidatorFn[] = [];
  if (field.required) list.push(field.kind === 'number' ? Validators.required : AppValidators.requiredText);
  if (field.kind === 'email') list.push(AppValidators.email);
  if (field.key === 'currency') list.push(rule('currencyCode', v => CURRENCY_CODE.test(v), 'Use a three-letter uppercase currency code.'));
  if (field.key === 'dailyRate') list.push(numberValidator({min: 0, decimals: 2}));
  if (field.key === 'decimalPlaces') list.push(numberValidator({integer: true, min: 0, max: 2}));
  if (register === 'currencies') {
    if (field.key === 'code') list.push(rule('currencyCode', v => CURRENCY_CODE.test(v.toUpperCase()), 'Use a three-letter currency code.'));
    if (field.key === 'name') list.push(Validators.maxLength(100));
    if (field.key === 'symbol') list.push(Validators.maxLength(8));
  }
  return list;
}

/** A new record's starting values. */
export function blankRecord(fields: RegisterField[]): Record<string, unknown> {
  return Object.fromEntries(fields.map(f => [f.key, f.key === 'currency' ? 'TZS' : f.key === 'decimalPlaces' ? 2 : '']));
}
