import {AbstractControl, UntypedFormControl, Validators} from '@angular/forms';
import {tinNumberValidator, vrnNumberValidator} from '../../validators/input-validators';

export class CustomValidators {

  /** Start Number Validation
   *
   * check for valid number ::: CustomValidators.number()
   * check for valid number and min value :: CustomValidators.number({min: 0})
   *  check for valid number and max value :: CustomValidators.number({max: 20})
   * check for valid number and value range ie: [0-20] ::  CustomValidators.number({min: 0, max: 20})
   *
   */
  static number(prms: { min?: number, max?: number } = {}): (control: UntypedFormControl) => { [key: string]: string } {
    const obj: { [key: string]: any } = {};
    obj['number'] = true;
    return (control: UntypedFormControl): { [key: string]: string } => {

      // if (isPresent(Validators.required(control))) {
      //   return null;
      // }

      const val: number = control.value;

      // if (isNaN(val) || /\D/.test(val.toString())) {
      //   return obj;
      // }
      if (prms.min && !isNaN(prms.min) && prms.max && !isNaN(prms.max)) {

        return val < prms.min || val > prms.max ? obj : {};
      }
      else if (prms.min && !isNaN(prms.min)) {

        return val < prms.min ? obj : {};
      } else if (prms.max && !isNaN(prms.max)) {

        return val > prms.max ? obj : {};
      } else {

        return {};
      }
    };
  }

}


export const phoneNumberValidator = '(255|0)([0-9]{9})$';
// The 9 digits after +255; the first is never 0 (the backend rejects +2550…).
export const phoneNumberPredixValidator = '([1-9][0-9]{8})$';
export const ninValidator = '([0-9]{20})$';
export const validNumberRegex = '^[0-9]*$';
export const urlValidator = /^(https?):\/\/[^\s/$.?#].[^\s]*$/;

export const REQUIRED_VALIDATOR = {
  name: 'required',
  message: 'This field is required',
  validator: Validators.required,
};
export const NUMBER_VALIDATOR = {
  name: 'number',
  message: 'Invalid  Number',
  validator: Validators.pattern(validNumberRegex)
};
// Same rules the backend checks; values are matched as written, never reshaped.
export const TIN_NUMBER_VALIDATOR = {
  name: 'pattern',
  message: 'Enter the TIN as 123-456-789',
  validator: Validators.pattern(tinNumberValidator)
};

export const VRN_NUMBER_VALIDATOR = {
  name: 'pattern',
  message: 'Enter the VRN as 40-012345-A',
  validator: Validators.pattern(vrnNumberValidator)
};

export const TZ_NUMBER_VALIDATOR = {
  name: 'number',
  message: 'Invalid Phone Number',
  validator: Validators.pattern(phoneNumberValidator)
};

export const PREFIX_TZ_NUMBER_VALIDATOR = {
  name: 'number',
  message: 'Invalid Phone Number',
  validator: Validators.pattern(phoneNumberPredixValidator)
};

export const NIN_VALIDATOR = {
  name: 'nin',
  message: 'Invalid NIDA Number',
  validator: Validators.pattern(ninValidator)
};

export const EMAIL_VALIDATOR = {
  name: 'email',
  message: 'Invalid Email',
  validator: Validators.email
};

// Person names: letters (any language), spaces, apostrophes, hyphens and dots. No digits or other symbols.
export const personNameRegex = /^[\p{L}\p{M}\s.'-]*$/u;

export const PERSON_NAME_VALIDATOR = {
  // Validators.pattern reports its error under 'pattern', which is what app-input looks up to show the message
  name: 'pattern',
  message: 'Name can only contain letters',
  validator: Validators.pattern(personNameRegex)
};

export const URL_VALIDATOR = {
  name: 'url',
  message: 'Invalid URL',
  validator: Validators.pattern(urlValidator)
};


/** Require a letter in supplied text; required validators handle absent values. */
export function containsLetterValidator(label: string) {
  return {
    name: 'containsLetter',
    message: `${label} must contain letters`,
    validator: (control: AbstractControl) => {
      const value = String(control.value ?? '');
      return !value || /\p{L}/u.test(value) ? null : {containsLetter: true};
    },
  };
}

/** On edit, let a value through unchanged when it equals the one loaded, as the backend does. */
export function unlessUnchanged<T extends {validator: (control: AbstractControl) => any}>(original: unknown, validation: T): T {
  return {
    ...validation,
    validator: (control: AbstractControl) =>
      original != null && original !== '' && control.value === original ? null : validation.validator(control),
  };
}
