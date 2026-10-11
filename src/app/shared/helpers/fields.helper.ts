import {DatePipe} from "@angular/common";
import {
  camelToSpaced,
  capitalizeFirstLetter,
  countOccurrences,
  fieldsArrayFromObj,
  getFirstPresentKey,
  trim,
  valueIncludes
} from "./functions.helper";
import {Compound, CompoundMapperInput, Field} from "../../common/interfaces/data.interfaces";






export const PAGEABLE_PARAM_KEYS = [
  'pageParam',
  'pageableParam',
  'searchData'
];

export const COMMON_SORT_KEYS = [
  'id',
  'createdAt',
  'updatedAt',
]

export const HELPER_KEYS = [
  'mod',
  'modified',
]


export const NAME_KEYS = [
  'display',
  'name',
  'title',
  'message',
  'recommendation',
  'company',
  'type',
  'comment',
  'detail',
  'description',
  'stage',
  'value',
  'user',
  'status',
  'amount'
];

export const INNER_NAME_KEYS = [
  "fullName",
  'display',
  'reportTitle',
  'messages',
  'company',
  'town',
  'assignee',
  'evaluator',
  'recommendation',
  'firmRegistration',
  'financialYear',
  'seap',
  'reportType',
  'billType',
  'title',
  'name',
  'approval',
  'comment',
  'details',
  'description',
  'stage',
  'contactValue',
  'member',
  'user',
  'value',
  'status',
  'Structure',
  'vehicleDetail',
  'vehicleRegistrationNumber',
  'amount',
  'owner',
  'booking',
  'decision',
]

export const COMPOUND_NAMED_KEYS: Compound [] = [
  {keys: ['firstname', 'middlename', 'lastname'], hasInitial: true, separator: ' ', mapper: getFullName},
  {keys: ['startingTown', 'viaTown', 'destinationTown'], separator: ' - ', mapper: combineObjectValues}
]

export function getFullName(x: CompoundMapperInput) {
  let middlename = x.hasInitial ? x?.object?.['middlename']?.[0]?.toUpperCase() : x?.object?.['middlename']
  return `${x?.object?.['firstname'] ?? ''} ${middlename ?? ''} ${x?.object?.['lastname'] ?? ''}`;
}

export function combineObjectValues(x: CompoundMapperInput) {
  let value = '';
  x?.keys.forEach(key => {
    let v = x?.object?.[key];
    if (v) value = `${value ?? ''}${!!value ? x?.separator : ''}${(isObject(v) ? getFirstNameField(v)?.value : v) ?? ''}`
  });

  return value;
}

export function formatFields(fields: Field[]) {
  if (!Array.isArray(fields)) return fields;
  return fields?.map(x => ({
    ...x,
    value: formatIfDate(x.value),
    name: capitalizeFirstLetter(camelToSpaced(x.name)).trim()
  }));
}

export function formatIfDate(value) {
  if (!value || typeof value !== "string") return value;
  if (!(Number(value?.split('-')[0]) > 0)) return value;
  if (!(countOccurrences(value, "-") === 2)) return value;
  if (value.length === '2023-09-10'.length) return formatDate(value);
  if (countOccurrences(value, ":") === 2) return formatDateTime(value);
  return value;
}

export function valueIsDate(value) {
  if (countOccurrences(value, ":") === 2) return true;
  return value && countOccurrences(value, "-") === 2 && value.length === 10;
}

export function objectHasKeys(object, keys: string[] | string, checkAll = true): boolean {
  if (!object || !keys) return false;
  let hasKeys = checkAll ? true : false;
  if (!Array.isArray(keys)) keys = [keys];
  keys?.forEach(key => hasKeys = checkAll ? hasKeys && object?.hasOwnProperty(key) : hasKeys || object?.hasOwnProperty(key));
  return hasKeys
}

export function getFirstNameField(object): Field {
  if (typeof object !== "object") return object;
  // check if can be compounded
  let compound: Compound = undefined;
  COMPOUND_NAMED_KEYS.forEach(compound_ => !compound && objectHasKeys(object, compound_.keys) && (compound = compound_));
  if (compound) return {
    value: compound.mapper({
      object: object,
      keys: compound?.keys,
      separator: compound?.separator,
      hasInitial: compound?.hasInitial
    })
  };

  let fields = getFields(object)?.filter(f => !isArray(f?.value));
  let field: Field;

  //priority as in namesInner_;
  INNER_NAME_KEYS.forEach(key => !field && (field = getFieldByKey(key, fields)));
  if (field && isObject(field.value)) field = getFirstNameField(field.value);
  return field;
}

// for objects
export function getFields(object_) {
  if (typeof object_ !== "object") return object_;
  // add properties for certains fields types// for indicator id, assign before filtering id field
  let object = {...object_};
  let fields = fieldsArrayFromObj(object);

  // hide ids if not staff fo // hide hidden,stickly for querying fields //hide empty strings and arrays
  fields = fields?.filter(f => !!f?.value || f?.value === false || f?.value === 0)?.filter(f => isADefinedField(f));
  return formatFields(fields);
}

export let formatDate = (date: any, format = 'yyyy-MM-dd'): string => new DatePipe('en-GB').transform(date, format);
export let formatDateTime = (date: string) => new DatePipe('en-GB').transform(date, ' dd - MMM - y | HH:mm');
export let isObject = (x) => isObject_(x) && !isString(x) && !isNumber(x) && !isArray(x) && isDefined(x);
export let isArray = (x): boolean => Array.isArray(x);
export let isBool = (x): boolean => typeof x === 'boolean';
export let isNumber = (x): boolean => typeof x === "number";
export let isString = (x): boolean => typeof x === 'string' && !!x?.length;
export let isObject_ = (x): boolean => (typeof x === "function") || (typeof x === "object");
export let isNotDefined = (x) => (x === undefined || x === null || x === '');
export let isDefined = (x) => (x !== undefined && x !== null && x !== '');
export let isADefinedField = (f: Field) => isBool(f?.value) || isArray(f?.value) || isString(f?.value) || isObject(f?.value) || isNumber(f?.value);
export let getFieldByKey = (key: string, fields: Field[]) => fields?.find(f => valueIncludes(f.key, key) && !valueIncludes(f.key, 'typename'));
export let getFirstPresentField = (o, keys_) => getFields(o).find(f => valueIncludes(trim(f.key), [getFirstPresentKey(o, keys_)]));
