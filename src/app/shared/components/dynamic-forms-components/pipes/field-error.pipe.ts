import {Pipe, PipeTransform} from '@angular/core';
import {AbstractControl, Validators} from '@angular/forms';
import {FieldConfig} from '../field.interface';

const requiredRef = Validators.required;

/** First failing validation message for a dynamic field, once the user has touched it. */
export function fieldError(field: FieldConfig | undefined, group: {get(k: string): AbstractControl | null} | undefined): string | null {
  const key = field?.key;
  const c = key ? group?.get(key) : null;
  if (!c || !c.invalid || !(c.touched || c.dirty)) return null;
  const v = (field.validations || []).find(x => c.hasError(x.name));
  return v?.message || (c.hasError('required') ? (field.label || 'This field') + ' is required.' : null);
}

/** `field | fieldError: group` (impure: follows control status). */
@Pipe({name: 'fieldError', standalone: true, pure: false})
export class FieldErrorPipe implements PipeTransform {
  transform(field: FieldConfig | undefined, group: {get(k: string): AbstractControl | null} | undefined): string | null {
    return fieldError(field, group);
  }
}

/** True when the field's control carries a required validator. */
@Pipe({name: 'fieldRequired', standalone: true, pure: false})
export class FieldRequiredPipe implements PipeTransform {
  transform(field: FieldConfig | undefined, group: {get(k: string): AbstractControl | null} | undefined): boolean {
    const c = field?.key ? group?.get(field.key) : null;
    return !!field?.required || !!c?.hasValidator?.(requiredRef);
  }
}
