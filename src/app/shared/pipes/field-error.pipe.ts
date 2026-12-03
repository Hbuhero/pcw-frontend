import {Pipe, PipeTransform} from '@angular/core';
import {AbstractControl} from '@angular/forms';
import {messageFor} from '../validators/validation-messages';

/**
 * `<mat-error>{{ form.controls.email | fieldError }}</mat-error>`
 *
 * mat-error only shows once Material decides the control is in error (touched or submitted), so
 * the pipe only maps the error to text. It is impure because the control object stays the same
 * while its errors change; the work per check is one object lookup.
 */
@Pipe({name: 'fieldError', standalone: true, pure: false})
export class FieldErrorPipe implements PipeTransform {
  transform(control: AbstractControl | null | undefined): string {
    return control?.errors ? messageFor(control.errors) : '';
  }
}
