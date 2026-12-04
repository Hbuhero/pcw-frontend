import {Observable} from "rxjs";
import {Option} from "../components/dynamic-forms-components/field.interface";

/** A dropdown filter shown next to the table search; its value is sent in the query's `filtering` input. */
export interface TableFilter {
  /** Field name in the backend filter input, e.g. 'manufacturerUid'. */
  key: string;
  label: string;
  options: Option[] | Observable<Option[]>;
  /** Label of the option that clears the filter. Defaults to 'All'. */
  allLabel?: string;
}

export interface TableColumn {
  keyword: string;
  title?: string;
  type?: TableColumnType;
  dateFormat?: string;
  sortableColumn?: any;
  isActionColumn?: boolean;
  columnClass?: string[];
  theadCellClass?: string | string[];
  tbodyCellClass?: string | string[];
}

export enum TableColumnType {
  index = 'index',
  text = 'text',
  html = 'html',
  number = 'number',
  currency = 'currency',
  date = 'date',
  url = 'url',
  img = 'img',
  pdf = 'pdf',
  inputCheckbox = 'inputCheckbox',
  camelCase = 'camelCase',
  enumTransform = 'enumTransform',
  boolean = 'boolean',
  ngTemplate = 'ngTemplate',
  starRating = 'starRating',
}

export enum IndexedDBTableName {
  advance_table_search = 'advance_table_search'
}
