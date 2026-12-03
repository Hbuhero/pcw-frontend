import {AbstractControl, ValidationErrors, ValidatorFn} from '@angular/forms';

export interface NumberRule {
  min?: number;
  max?: number;
  /** Whole numbers only. */
  integer?: boolean;
  /** Most decimal places allowed, e.g. 2 for money. */
  decimals?: number;
}

/**
 * NCC's NumberValidator, which was commented out there, rebuilt as a typed ValidatorFn.
 * Empty values pass (pair with Validators.required). Errors: `number`, `integer`, `decimals`,
 * `min` and `max` with Angular's own {min, actual} / {max, actual} shape, so the same
 * message text serves Validators.min/max.
 */
export function numberValidator(rule: NumberRule = {}): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = control.value;
    if (raw === null || raw === undefined || raw === '') return null;
    const text = String(raw).trim().replace(/,/g, '');
    const value = Number(text);
    if (text === '' || !Number.isFinite(value)) return {number: true};
    if (rule.integer && !Number.isInteger(value)) return {integer: true};
    if (rule.decimals !== undefined) {
      const places = (text.split('.')[1] ?? '').length;
      if (places > rule.decimals) return {decimals: {max: rule.decimals, actual: places}};
    }
    if (rule.min !== undefined && value < rule.min) return {min: {min: rule.min, actual: value}};
    if (rule.max !== undefined && value > rule.max) return {max: {max: rule.max, actual: value}};
    return null;
  };
}

/** NCC's class name, kept so code ported from NCC compiles unchanged. */
export class NumberValidator {
  static number(rule: NumberRule = {}): ValidatorFn {
    return numberValidator(rule);
  }
}
