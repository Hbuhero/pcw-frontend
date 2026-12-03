import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {FormBuilder, FormControl, FormGroup} from '@angular/forms';
import {FORM_IMPORTS} from '../../../material-module/form-imports';
import {AppValidators} from '../../../validators/input-validators';
import {SelectOption} from '../../../interfaces/data.interfaces';

export type Gender = 'MALE' | 'FEMALE';
export const GENDERS: SelectOption<Gender>[] = [{value: 'MALE', label: 'Male'}, {value: 'FEMALE', label: 'Female'}];

export interface PersonDetails {
  firstName: string; middleName: string; lastName: string; phone: string; gender: Gender | null; dateOfBirth: string;
}
export type PersonDetailsForm = FormGroup<{[K in keyof PersonDetails]: FormControl<PersonDetails[K]>}>;

/** The person-details FormGroup, filled from what is saved. Used by My profile and by an admin editing a user. */
export function personDetailsForm(fb: FormBuilder, from?: Partial<Record<keyof PersonDetails, unknown>> | null): PersonDetailsForm {
  return fb.nonNullable.group({
    firstName: [String(from?.firstName ?? ''), AppValidators.requiredText],
    middleName: [String(from?.middleName ?? '')],
    lastName: [String(from?.lastName ?? ''), AppValidators.requiredText],
    phone: [String(from?.phone ?? ''), AppValidators.phone],
    gender: [(from?.gender as Gender | null) ?? null as Gender | null],
    dateOfBirth: [String(from?.dateOfBirth ?? '')],
  });
}

/** What the API takes: trimmed text, and null for an unset date. */
export function personDetailsValue(form: PersonDetailsForm): Omit<PersonDetails, 'dateOfBirth'> & {dateOfBirth: string | null} {
  const v = form.getRawValue();
  return {firstName: v.firstName.trim(), middleName: v.middleName.trim(), lastName: v.lastName.trim(), phone: v.phone.trim(),
    gender: v.gender, dateOfBirth: v.dateOfBirth || null};
}

/** The six person-details fields in a two-column grid, bound to a personDetailsForm(). */
@Component({
  selector: 'pcw-person-fields',
  standalone: true,
  imports: [...FORM_IMPORTS],
  templateUrl: './person-fields.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PersonFieldsComponent {
  readonly form = input.required<PersonDetailsForm>();
  protected readonly genders = GENDERS;
}
