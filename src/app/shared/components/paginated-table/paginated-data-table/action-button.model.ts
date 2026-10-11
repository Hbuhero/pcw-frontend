export interface DataTableActionButton {
  id: string;
  label: string;
  icon?: string;
  iconType?: 'MAT' | 'SVG';
  image?: string;
  title: string;
  textColor?: string;
  classColor?: string;
  class?: string;
  loading_message?: string;
  confirm_message?: string;
  confirm_first?: boolean;
  permissions?:string[];
    hidden?: boolean; 

  // Custom Buttons
  color?: 'primary' | 'accent' | 'warn';
  badgeKey?: string;

  action: string; // unique action that will be emmited to you

  [otherOptions: string]: any;
}
