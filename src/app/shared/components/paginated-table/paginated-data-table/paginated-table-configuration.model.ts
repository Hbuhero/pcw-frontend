import {AccountTypeEnum} from "../../../../common/interfaces/global-interfaces";

export interface TableConfiguration {
  tableColumns: TableColumn[];
  tableCaption?: string;
  query?: any;
  allowPagination?: boolean;
  useRowClick?: boolean;
  tableNotifications?: any;
  actionIcons: TableAction;
  doneLoading?: any;
  deleting: { [id: string | number]: boolean };
  showSearch?: boolean;
  showBorder?: boolean;
  allowDataEdition?: boolean;
  showNumbers?: boolean;
  empty_msg?: string;
  customPrimaryMessage?: string;
  useFullObject?: boolean;
  active: { [id: string | number]: boolean };
  error?: any;
  loading?: any;
  hideExport?: any;
  tableList?: any[];
  allowSorting?: boolean;
  useMultiViews?: boolean;
}

export interface TableColumn {
  name: string;
  label: string;
  type?: 'svgIcon' | 'matIcon' | 'date' | 'dateTime' | 'image' | 'number' | 'status' | 'color' | 'checkbox' | 'image/video' | 'video';
  statusTone?: (item: any) => 'green' | 'amber' | 'rose' | 'accent' | 'neutral';
  info?: string;
  link?: string;
  showFunction?: (item: any) => boolean;
  disabled?: boolean;
  case?: 'titlecase' | 'uppercase' | 'lowercase';
  align?: string;
  stylingClass?: string | ((item: any) => string);
  subTitle?: TableColumn;
}

export interface TableAction {
  edit?: boolean;
  print?: boolean;
  more?: boolean;
  cancel?: boolean;
  download?: boolean;
  customPrimary?: boolean;
  delete?: boolean;
  // checkBox?: boolean;
}


export interface UserTypesControl {
  [id: string]: AccountTypeEnum[]
}
