import { AbstractControl, UntypedFormControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';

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
      } else if (prms.min && !isNaN(prms.min)) {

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
export const phoneNumberPredixValidator = '([0-9]{9})$';
export const ninValidator = '([0-9]{20})$';
export const validNumberRegex = '^[0-9]*$';
export const tinValidator = '([0-9]{9})$';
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
export const TIN_NUMBER_VALIDATOR = {
  name: 'number',
  message: 'Invalid TIN Number',
  validator: Validators.pattern(tinValidator)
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

export const URL_VALIDATOR = {
  name: 'url',
  message: 'Invalid URL',
  validator: Validators.pattern(urlValidator)
};


interface ValidatorDescriptor {
  name: string;
  message: string;
  validator: ValidatorFn;
}

const SADC_PHONE_RULES: Record<
  string,
  { country: string; regex: RegExp; example: string }
> = {
  '244': {
    country: 'Angola',
    regex: /^(\+244|244|0)\d{9}$/,
    example: '+244XXXXXXXXX | 244XXXXXXXXX | 0XXXXXXXXX'
  },
  '267': {
    country: 'Botswana',
    regex: /^(\+267|267|0)\d{8}$/,
    example: '+267XXXXXXXX | 267XXXXXXXX | 0XXXXXXXX'
  },
  '269': {
    country: 'Comoros',
    regex: /^(\+269|269|0)\d{7}$/,
    example: '+269XXXXXXX | 269XXXXXXX | 0XXXXXXX'
  },
  '243': {
    country: 'DRC',
    regex: /^(\+243|243|0)\d{9}$/,
    example: '+243XXXXXXXXX | 243XXXXXXXXX | 0XXXXXXXXX'
  },
  '268': {
    country: 'Eswatini',
    regex: /^(\+268|268|0)\d{8}$/,
    example: '+268XXXXXXXX | 268XXXXXXXX | 0XXXXXXXX'
  },
  '266': {
    country: 'Lesotho',
    regex: /^(\+266|266|0)\d{8}$/,
    example: '+266XXXXXXXX | 266XXXXXXXX | 0XXXXXXXX'
  },
  '261': {
    country: 'Madagascar',
    regex: /^(\+261|261|0)\d{9}$/,
    example: '+261XXXXXXXXX | 261XXXXXXXXX | 0XXXXXXXXX'
  },
  '265': {
    country: 'Malawi',
    regex: /^(\+265|265|0)\d{9}$/,
    example: '+265XXXXXXXXX | 265XXXXXXXXX | 0XXXXXXXXX'
  },
  '230': {
    country: 'Mauritius',
    regex: /^(\+230|230|0)\d{8}$/,
    example: '+230XXXXXXXX | 230XXXXXXXX | 0XXXXXXXX'
  },
  '258': {
    country: 'Mozambique',
    regex: /^(\+258|258|0)\d{9}$/,
    example: '+258XXXXXXXXX | 258XXXXXXXXX | 0XXXXXXXXX'
  },
  '264': {
    country: 'Namibia',
    regex: /^(\+264|264|0)\d{9}$/,
    example: '+264XXXXXXXXX | 264XXXXXXXXX | 0XXXXXXXXX'
  },
  '248': {
    country: 'Seychelles',
    regex: /^(\+248|248|0)\d{7}$/,
    example: '+248XXXXXXX | 248XXXXXXX | 0XXXXXXX'
  },
  '27': {
    country: 'South Africa',
    regex: /^(\+27|27|0)\d{9}$/,
    example: '+27XXXXXXXXX | 27XXXXXXXXX | 0XXXXXXXXX'
  },
  '255': {
    country: 'Tanzania',
    regex: /^(\+255|255|0)\d{9}$/,
    example: '+255XXXXXXXXX | 255XXXXXXXXX | 0XXXXXXXXX'
  },
  '260': {
    country: 'Zambia',
    regex: /^(\+260|260|0)\d{9}$/,
    example: '+260XXXXXXXXX | 260XXXXXXXXX | 0XXXXXXXXX'
  },
  '263': {
    country: 'Zimbabwe',
    regex: /^(\+263|263|0)\d{9}$/,
    example: '+263XXXXXXXXX | 263XXXXXXXXX | 0XXXXXXXXX'
  }
};

/**
 * Factory: returns a validator descriptor { name, message, validator }
 */
export function phoneValidatorForCountry(
  countryDialCode: string | number
): ValidatorDescriptor {
  const dial = String(countryDialCode).replace(/^\+/, '').trim();
  const rule = SADC_PHONE_RULES[dial];

  const validator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
    const raw = String(control?.value || '').trim();
    if (!raw) return null;

    if (!rule) {
      return /^\+?\d{7,12}$/.test(raw)
        ? null
        : {
          number: {
            valid: false,
            message: 'Invalid number (unknown country code)'
          }
        };
    }

    if (!rule.regex.test(raw)) {
      return {
        number: {
          valid: false,
          message: `Invalid number for ${rule.country} (formats: ${rule.example})`
        }
      };
    }

    return null;
  };

  return {
    name: 'number',
    message: `Invalid number for ${rule?.country ?? 'this country'}`,
    validator
  };
}

