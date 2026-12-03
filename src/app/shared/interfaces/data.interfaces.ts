import {Observable} from "rxjs";
import {IconTypeEnum, SearchOperationType} from "./global-interfaces";


export interface MenuItem {
  name?: string;
  description?: string;
  lang?: string;
  route?: string;
  iconType?: IconTypeEnum;
  icon?: string;
  color?: string;
  permissions?: string[];
  url?: string;
  disabled?: boolean;
  isHint?: boolean;
  children?: MenuItem[];
  slug?: string;
}

export interface AuthTokenModel {
  access_token: string;
  access_expires_at: number;
  refresh_token: string;
  refresh_expires_at: number;
  user?: any;
}

export interface DialogData {
  icon?: string;
  iconType?: IconTypeEnum;
  title?: string;
  message?: string;
  dialogValue?: any;
  buttons?: DialogButtons[];
}

export interface DialogButtons {
  title?: string;
  value?: any;
}

export interface SearchInput {
  regex?: boolean;
  value?: string;
}

export enum AccessModule {
  UAA = 'UAA',
  SETTINGS = 'SETTINGS'
}



export interface CompoundMapperInput {
  object: any,
  keys?: any[],
  separator?: string,
  hasInitial?: boolean,
}

export interface Compound {
  keys: string[],
  separator: string,
  hasInitial?: boolean,
  mapper?: (item: CompoundMapperInput) => string,
}


export interface Item {
  name?: string;
  slug?: string;
  icon?: string;
  isValid?: boolean;
  isNotSaved?: boolean;
  active?: boolean;
  fields?: Field[];
  itemAction$?: any | Observable<boolean>;

  [otherOptions: string]: any;
}


export interface Field {
  icon?: string;
  key?: string;
  type?: string;
  name?: string;
  label?: string;
  value?: any;
  hidden?: boolean;
  sensitive?: boolean;
  length?: number;
  class?: string;
  hasTabularDisplay?: boolean;
  innerVisibleFields?: string[];
  fieldString?: string;
  col?: string;
  order?: number;
}

export type ButtonType = ('button' | 'fab' | 'mini-fab' | 'icon' | 'mini-icon');

export interface ActionButton {
  label?: string;
  slug?: string;
  icon?: string;
  iconType?: 'MAT' | 'SVG';
  class?: string;
  toolTip?: string;
  loadingMessage?: string;
  confirmMessage?: string;
  confirmFirst?: boolean;
  disabled?: boolean;
  visible?: boolean;
  hide?: boolean;

  type?: ButtonType;
  action?: string; // unique action that will be emitted to you

  data?: any;
  permissions?: string[];
  buttons?: ActionButton[];

  callBack?: (x?: any) => void | any;
  showFunction?: (item: any) => boolean;
  hideFunction?: (item: any) => boolean;

  id?:string;
  title?:string;
  [otherOptions: string]: any;

}

export interface SearchState {
  key?: string;
  name?: string;
  values?: any[];
  active?: boolean;
  value?: any;
  locked?: boolean;
  searchType?: SearchOperationType;
  type?: 'list' | 'select' | 'radio' | 'toggle' | 'checkbox' | 'range' | 'date' | 'dateRange';
  format?: string;
}


export interface Statistics {
  title?: string;
  total?: number;
  users?: number;
  role?: string;
}

export interface DataPerBankCOdeStatistics {
  bankCode?: string;
  total?: number;
  messageType?: string;
}


export interface BaseModel {
  id?: string;
  uuid?: string;
  isActive?: boolean;
  createdAt?: string;

  [otherOptions: string]: any;
}


export type ValueType = ('object' | 'number' | 'array' | 'string' | 'boolean');

export type InputType = ('text' | 'email' | 'password' | 'number' | 'tel' | 'range' | 'textarea'
  | 'select' | 'radio' | 'checkbox' | 'file' | 'url' | 'toggle' | 'date'
  )


/** One choice in a mat-select, radio group or chip list. */
export interface SelectOption<T = unknown> {
  value: T;
  label: string;
  note?: string;
  disabled?: boolean;
}
