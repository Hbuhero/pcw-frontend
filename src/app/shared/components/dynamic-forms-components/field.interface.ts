import { ValidationErrors } from '@angular/forms';
import { DateFilterFn } from '@angular/material/datepicker';
import { Observable } from 'rxjs';

export interface Validator {
  name: string;
  validator: ValidationErrors;
  message: string;
}

export interface Option {
  value: any;
  name: string;
  disabled?: boolean;
  loading?: boolean;
}


// export interface ControlCondition { key: any; value: any; }
type HH =
  '00'
  | '01'
  | '02'
  | '03'
  | '04'
  | '05'
  | '06'
  | '07'
  | '08'
  | '09'
  | '10'
  | '11'
  | '12'
  | '13'
  | '14'
  | '15'
  | '16'
  | '17'
  | '18'
  | '19'
  | '20'
  | '21'
  | '22'
  | '23';
type MM =
  '00'
  | '01'
  | '02'
  | '03'
  | '04'
  | '05'
  | '06'
  | '07'
  | '08'
  | '09'
  | '10'
  | '11'
  | '12'
  | '13'
  | '14'
  | '15'
  | '16'
  | '17'
  | '18'
  | '19'
  | '20'
  | '21'
  | '22'
  | '23'
  | '24'
  | '25'
  | '26'
  | '27'
  | '28'
  | '29'
  | '30'
  | '31'
  | '32'
  | '33'
  | '34'
  | '35'
  | '36'
  | '37'
  | '38'
  | '39'
  | '40'
  | '41'
  | '42'
  | '43'
  | '44'
  | '45'
  | '46'
  | '47'
  | '48'
  | '49'
  | '50'
  | '51'
  | '52'
  | '53'
  | '54'
  | '55'
  | '56'
  | '57'
  | '58'
  | '59';

type Time = `${HH}:${MM}`

export interface BaseConfig {
  label?: string;
  isLoading?: boolean;
  placeholder?: string;
  key?: string;
  otherKey?: string;
  hint?: string;
  icon?: string;
  showCounter?: boolean;
  callback?: (value: any) => void;
  maxLength?: number;
  additionalVariables?: { [id: string]: any };
  /** Used when type used is of input */
  inputType?:
  | 'email'
  | 'number'
  | 'password'
  | 'color'
  | 'tel'
  | 'text'
  | 'time'
  | 'url'
  | 'hidden'
  | 'datetime-local';
  options?: Observable<Option[]> | Option[];
  collections?: any;
  type?: FieldType;
  value?: any;
  maxTime?: Time;
  minTime?: Time;
  /** When Field is not used in a form group, 'required' can be used directly */
  required?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  visible?: boolean;
  minDate?: Date;
  maxDate?: Date;
  minInput?: Time | number;
  maxInput?: Time | number;
  pickerDateFilters?: DateFilterFn<Date>;
  multiple?: boolean;
  showWhen?: string;
  hideRequiredMarker?: boolean;
  rowClass?: string;
  showOtherOption?: boolean;
  validations?: Validator[];
  acceptType?: ('.pdf' | '.xls' | '.png' | '.jpg' | '.mp4' | '.csv' | '.svg')[];
  /** @deprecated The filterValueKey is deprecated, soon will be removed. Use emitted fieldData */
  filterValueKey?: string;
  /** @deprecated The filterKey is deprecated, soon will be removed. Use emitted fieldData */
  filterKey?: string;
  dateFormat?: string;
  dateFormatValue?: boolean;
  showCancel?: boolean;
  /** @deprecated The useObservable is deprecated, soon will be  removed */
  useObservable?: boolean;
  buttonColor?: 'primary' | 'accent' | 'warn';
  buttonConfirmFirst?: boolean;
  buttonConfirmText?: boolean;
  hintDanger?: boolean;
  virtualScroll?: boolean;
  searchFields?: string[];
  sortField?: string;
  sortDirection?: 'ASC' | 'DESC';
  textEditorHeight?: string;
  /** @deprecated The queryKey is deprecated, it is no longer used */
  queryKey?: string;
  query?: any;
  /** Key for display name  */
  optionName?: string;
  /** Key for option id  */
  optionValue?: string;
  /** Option network fetch policy  */
  fetchPolicy?: 'cache-first' | 'network-only';
  /** Mandatory Filter Input */
  mustHaveFilters?: {
    fieldName: string;
    value1?: string | boolean;
    operation:
    | 'BTN'
    | 'EQ'
    | 'GT'
    | 'GTE'
    | 'ILK'
    | 'IN'
    | 'LK'
    | 'LT'
    | 'LTE'
    | 'ME'
    | 'MS'
    | 'NE'
    | 'NIN';
    value2?: string;
    /** Used with IN and NIN operation */
    inValues?: string[];
  }[];
  optionData?: { value: any; loading: boolean; error?: any };
  /** Preventing server data from concatinating with existing data */
  preventConcat?: boolean;
  /** Display dynamic pipe
   * For each pipe use its corresponding pipe arguments as they are defined in DynamicPipe class
   */
  dynamicPipes?: {
    pipe:
    | 'financialYear'
    | 'numberWithComma'
    | 'replace'
    | 'date'
    | 'titleCase'
    | 'upperCase'
    | 'defaultCase';
    firstArgs?: any;
    secondArgs?: any;
    thirdArgs?: any;
  }[];
  /** Used to order fields */
  order?: number;
  /** number of items added per page */
  pageSize?: number;

  /** Table Column to be used in  */
  tableColumns?: Array<{
    name: string;
    label: string;
    type?: string;
    info?: string;
    case?: 'titlecase' | 'uppercase' | 'lowercase';
  }>;

  /** Map Function to map items from server */
  mapFunction?: (item: any) => {};

  noSearchFields?: string[];

  removeUnderscore?: boolean;

  /** Custom Paginated Variables  */
  customVariables?: { [key: string]: any };

  /** Key used to check duplicate in array , used to disable select options  */
  duplicateCheckKey?: string;

  uploadAttachment?: boolean;
  useClaudFlare?:boolean;
  useClaudFlareStream?:boolean;
  encryptFile?: boolean;

  fileType?: 'LOGO' | 'PROFILE' | 'EVIDENCE';

  useSvgNameAsIcon?: boolean;
  useMatNameAsIcon?: boolean;
  showInputMask?: boolean;
  mask?: string;
  /** Keep the mask's own characters (e.g. the hyphens of 000-000-000) in the value; ngx-mask drops them by default. */
  dropSpecialCharacters?: boolean;
  /** Show and hand the form the value in capitals, whatever case was typed. */
  uppercase?: boolean;
  /** paginatedselect: the query's filter that receives the search box (default 'search'). */
  searchFilterKey?: string;
  /** paginatedselect: options for the values already selected (e.g. an operator's equipment), pinned without a lookup. */
  initialOptions?: any[];
  inputPrefix?: string;
  rows?: number;

  startDateKey?: string;
  endDateKey?: string;
  startDateLabel?: string;
  endDateLabel?: string;
  rangePickerFilter?: DateFilterFn<Date>;

  /** Expected dimensions/ratio for uploaded media, referenced from the display placeholder */
  imageRequirement?: {
    /** Expected width / height ratio, e.g. 3 / 2 = 1.5 for a landscape hero */
    aspectRatio?: number;
    /** Acceptable deviation from the expected ratio (as fraction), default 0.08 */
    tolerance?: number;
    /** Minimum required width in pixels */
    minWidth?: number;
    /** Minimum required height in pixels */
    minHeight?: number;
    /** Short helper text shown in the upload area */
    hint?: string;
  };
}

interface OtherTypeQuestions extends BaseConfig {
  type:
  | FieldType.input
  | FieldType.inputChip
  | FieldType.inputMap
  | FieldType.textarea
  | FieldType.texteditor
  | FieldType.date
  | FieldType.checkbox
  | FieldType.time24
  | FieldType.number
  | FieldType.time;
  key: string;
}

interface FormButton extends BaseConfig {
  type: FieldType.button;
  key?: string;
}

interface QuestionAttachment extends BaseConfig {
  type: FieldType.attachment;
  acceptType: ('.pdf' | '.xls' | '.png' | '.jpg' | '.csv')[];
  uploadAttachment: boolean;
  mode: 'single' | 'multiple';
  key: string;
}

interface QuestionDropDownAndRadioButton extends BaseConfig {
  type: FieldType.select | FieldType.radiobutton;
  options: Observable<any[]> | any[];
  key: string;
}

interface QuestionGroupDropDown extends BaseConfig {
  type: FieldType.groupselect;
  groupOptions: Observable<{ groupItems: [] }[]>;
  key: string;
}

interface QuestionPaginatedDropdown extends BaseConfig {
  type: FieldType.paginatedselect;
  key: string;
  /** Only for the "choose from a table" dialog; the select searches through `searchFilterKey`. */
  searchFields?: string[];
  sortField: string;
  /** A pageable query taking `$searchDto: SearchDataDto!` and `$filtering`. */
  query: any;
  /** Comma-separated paths joined into the label; or leave it out and set `name` in `mapFunction`. */
  optionName?: string;
  optionValue: string;
}

interface QuestionPhoneInputDropdown extends BaseConfig {
  type: FieldType.phoneInput;
  key: string;
  searchFields: string[];
  sortField: string;
  query: any;
  optionName: string;
  optionValue: string;
}

interface QuestionPaginatedDropdownOut extends BaseConfig {
  key: string;
}

interface QuestionInput extends BaseConfig {
  type: FieldType.input;
  inputType:
  | 'email'
  | 'number'
  | 'password'
  | 'tel'
  | 'text'
  | 'time'
  | 'url'
  | 'hidden';
  key: string;
}

interface HeadingSection extends BaseConfig {
  headingTitle: string;
}

interface QuestionDateRange extends BaseConfig {
  type: FieldType.daterange;
  key: string; // usually used for the combined range or for backend binding
  startDateKey?: string;
  endDateKey?: string;
}


export enum FieldType {

  input = 'input',

  inputChip = 'inputChip',

  inputMap = 'inputMap',

  chip = 'chip',

  textarea = 'textarea',

  texteditor = 'texteditor',

  radiobutton = 'radiobutton',

  select = 'select',

  paginatedselect = 'paginatedselect',

  phoneInput = 'phoneInput',

  groupselect = 'groupselect',

  date = 'date',

  time = 'time',

  time24 = 'time24',

  button = 'button',

  checkbox = 'checkbox',

  attachment = 'attachment',

  mediaupload = 'mediaupload',

  number = 'number',

  daterange = 'daterange',


}

export type FieldConfig =
  | QuestionPaginatedDropdownOut
  | QuestionPhoneInputDropdown
  | OtherTypeQuestions
  | QuestionAttachment
  | QuestionInput
  | FormButton
  | QuestionPaginatedDropdown
  | QuestionGroupDropDown
  | HeadingSection
  | QuestionDropDownAndRadioButton
  | QuestionDateRange;

export interface PreviousDocument {
  fieldKey: string;
  title?: string;
  attachmentUuid: string;
  format: string
}
