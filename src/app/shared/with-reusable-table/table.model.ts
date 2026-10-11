export interface ColumnConfig {
  key: string; 
  label: string;     
  type?: 'text' | 'profile' | 'status' | 'action'; 
}

export interface TableAction {
  type: 'view' | 'activate' | 'custom';
  row: any;
}