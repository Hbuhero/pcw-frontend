import {Tone} from '../../helpers/tone';

export interface DataColumn {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  muted?: boolean;
  sortable?: boolean;
  /** text (default) reads CellText or a plain value; chip reads CellChip; bar reads {value, color}. */
  type?: 'text' | 'chip' | 'bar' | 'action' | 'template';
}
export interface CellText { text: string | number; sub?: string; strong?: boolean; color?: string; }
export interface CellChip { label: string; tone: Tone | string; }
export interface CellBar { value: number; color?: string; }
export interface CellAction { label: string; primary?: boolean; disabled?: boolean; onClick?: () => void; }
export interface DataRow { uid?: string; id?: string | number; highlight?: boolean; [key: string]: unknown; }
export interface TableSort { key: string; direction: 'asc' | 'desc'; }
export interface TableRowAction { key: string; label: string; icon?: string; disabled?: boolean; danger?: boolean; }
