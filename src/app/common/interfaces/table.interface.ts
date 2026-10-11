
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
  number = 'number',
  date = 'date',
  url = 'url',
  img = 'img',
  inputCheckbox = 'inputCheckbox',
  projection = 'projection'
}

export enum IndexedDBTableName {
  advance_table_search = 'advance_table_search'
}
