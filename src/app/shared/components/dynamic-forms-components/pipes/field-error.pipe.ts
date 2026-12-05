import {Pipe, PipeTransform} from '@angular/core';
import {AbstractControl, ValidatorFn, Validators} from '@angular/forms';
import {FieldConfig} from '../field.interface';

const requiredRef = Validators.required;

/**
 * First failing validation message for a dynamic field, once the user has touched or typed in it.
 * Each declared validator is run against the control rather than matched by `name`: a validation's
 * name rarely equals the error key it reports (every Validators.pattern reports 'pattern'), and
 * matching by name left the field invalid with no message.
 */
export function fieldError(field: FieldConfig | undefined, group: {get(k: string): AbstractControl | null} | undefined): string | null {
  const key = field?.key;
  const c = key ? group?.get(key) : null;
  if (!c || !c.invalid || !(c.touched || c.dirty)) return null;
  const failing = (field.validations || []).find((x) => {
    const errors = typeof x.validator === 'function' ? (x.validator as unknown as ValidatorFn)(c) : null;
    return !!errors && Object.keys(errors).length > 0;
  });
  if (failing?.message) return failing.message;
  if (c.hasError('required')) return (field.label || 'This field') + ' is required.';
  return 'Check this field.';
}

/** `field | fieldError: group` (impure: follows control status). */
@Pipe({name: 'fieldError', standalone: true, pure: false})
export class FieldErrorPipe implements PipeTransform {
  transform(field: FieldConfig | undefined, group: {get(k: string): AbstractControl | null} | undefined): string | null {
    return fieldError(field, group);
  }
}

/**
 * True when the field is declared required: by `required`, a required validator on the control, or one in
 * its validations. Read from the declaration, not from the control's errors, so a filled-in or not yet
 * validated field still shows its marker.
 */
export function isFieldRequired(field: FieldConfig | undefined, group: {get(k: string): AbstractControl | null} | undefined): boolean {
  const c = field?.key ? group?.get(field.key) : null;
  // The form composes a field's validators into one function, so hasValidator() alone misses them.
  return !!field?.required || !!c?.hasValidator?.(requiredRef)
    || !!field?.validations?.some((x) => (x.validator as unknown) === requiredRef);
}

/** `field | fieldRequired: group` (impure: follows the field's validators). */
@Pipe({name: 'fieldRequired', standalone: true, pure: false})
export class FieldRequiredPipe implements PipeTransform {
  transform(field: FieldConfig | undefined, group: {get(k: string): AbstractControl | null} | undefined): boolean {
    return isFieldRequired(field, group);
  }
}
