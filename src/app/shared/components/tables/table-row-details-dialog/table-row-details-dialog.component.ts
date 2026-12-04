import {Component, inject} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialog} from '@angular/material/dialog';
import {TableColumn, TableColumnType} from '../../../interfaces/table.interface';
import {tableKeywordValue} from '../../../pipes/table-keyword.pipe';

interface RowDetail {
  label: string;
  value: string;
}

interface RowDetailsDialogData {
  details: RowDetail[];
}

/** Open the full values of the columns displayed for one data-table row. */
export function openTableRowDetails(
  dialog: MatDialog,
  columns: TableColumn[],
  row: Record<string, unknown>,
): void {
  const details = columns
    .filter((column) => column.title && column.keyword && !column.isActionColumn
      && column.type !== TableColumnType.index
      && column.type !== TableColumnType.inputCheckbox)
    .map((column) => ({
      label: column.title!,
      value: fullValue(tableKeywordValue(row, column.keyword), column.type),
    }));

  dialog.open(TableRowDetailsDialogComponent, {
    data: {details} satisfies RowDetailsDialogData,
    width: '640px',
    maxWidth: 'calc(100vw - 32px)',
  });
}

function fullValue(value: unknown, type?: TableColumnType): string {
  if (value == null || value === '') return '—';
  if (type === TableColumnType.boolean) return value ? 'Yes' : 'No';
  if (type === TableColumnType.html) {
    return new DOMParser().parseFromString(String(value), 'text/html').body.textContent?.trim() || '—';
  }
  if (Array.isArray(value)) return value.map((item) => String(item)).join(', ');
  if (typeof value === 'object') return JSON.stringify(value) ?? String(value);
  return String(value);
}

@Component({
  selector: 'app-table-row-details-dialog',
  templateUrl: './table-row-details-dialog.component.html',
  standalone: false,
})
export class TableRowDetailsDialogComponent {
  readonly data: RowDetailsDialogData = inject(MAT_DIALOG_DATA);
}
