import {NgTemplateOutlet} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, input, output, TemplateRef} from '@angular/core';
import {MatButton, MatIconButton} from '@angular/material/button';
import {MatCheckbox} from '@angular/material/checkbox';
import {MatIcon} from '@angular/material/icon';
import {MatMenu, MatMenuItem, MatMenuTrigger} from '@angular/material/menu';
import {MatPaginator, PageEvent} from '@angular/material/paginator';
import {MatSelect} from '@angular/material/select';
import {MatOption} from '@angular/material/core';
import {MatSort, MatSortHeader, Sort} from '@angular/material/sort';
import {MatTableModule} from '@angular/material/table';
import {EmptyDataComponent} from '../empty-data/empty-data.component';
import {ProgressBarComponent} from '../progress-bar/progress-bar.component';
import {StatusChipComponent} from '../status-chip/status-chip.component';
import {CellAction, CellBar, CellChip, CellText, DataColumn, DataRow, TableRowAction, TableSort} from './data-table.model';

/**
 * A controlled table on MatTable: the host owns the rows, sort and one-based page, and reacts to
 * the events. Sorting is MatSort, paging MatPaginator, row menus mat-menu, selection mat-checkbox.
 * At phone widths `mobileCards` swaps rows for cards (title and meta keys pick the heading).
 *
 * Cells: a plain value or CellText {text, sub, strong}; `chip` → CellChip; `bar` → CellBar;
 * `action` → CellAction button; `template` → templates[key] with the row as $implicit.
 */
@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [
    NgTemplateOutlet, MatTableModule, MatSort, MatSortHeader, MatPaginator, MatCheckbox, MatMenu, MatMenuItem,
    MatMenuTrigger, MatIconButton, MatButton, MatIcon, MatSelect, MatOption, EmptyDataComponent, ProgressBarComponent,
    StatusChipComponent,
  ],
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DataTableComponent<T extends object = DataRow> {
  readonly columns = input<DataColumn[]>([]);
  readonly rows = input<T[]>([]);
  readonly rowKey = input<((row: T) => string | number) | null>(null);
  readonly label = input('Records');
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly emptyTitle = input('No records');
  readonly emptyBody = input<string | null>('No records match this view.');
  readonly clickable = input(false);
  readonly templates = input<Record<string, TemplateRef<unknown>>>({});
  readonly mobileCards = input(false);
  readonly cardTitleKey = input('name');
  readonly cardMetaKey = input('code');
  readonly selectable = input(false);
  readonly selectedIds = input<Array<string | number>>([]);
  readonly rowActions = input<((row: T) => TableRowAction[]) | null>(null);
  readonly sort = input<TableSort | null>(null);
  /** One-based. Paging shows once `total` is set. */
  readonly page = input(1);
  readonly pageSize = input(10);
  readonly total = input<number | null>(null);
  /** Empty hides the page-size picker. */
  readonly pageSizeOptions = input<number[]>([]);

  readonly retry = output<void>();
  readonly rowClick = output<T>();
  readonly rowAction = output<{row: T; key: string}>();
  readonly menuAction = output<{row: T; action: string}>();
  readonly selectionChange = output<Array<string | number>>();
  readonly sortChange = output<TableSort>();
  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();

  protected readonly skeletonRows = [0, 1, 2, 3];
  protected readonly displayed = computed(() => [
    ...(this.selectable() ? ['__select'] : []),
    ...this.columns().map(c => c.key),
    ...(this.rowActions() ? ['__actions'] : []),
  ]);
  protected readonly sortable = computed(() => this.columns().filter(c => c.sortable));
  protected readonly hasActionColumn = computed(() => this.columns().some(c => c.type === 'action'));
  protected readonly allSelected = computed(() => !!this.rows().length && this.rows().every(r => this.isSelected(r)));
  protected readonly someSelected = computed(() => this.rows().some(r => this.isSelected(r)));

  identity(row: T): string | number {
    const key = this.rowKey()?.(row) ?? (row as DataRow).uid ?? (row as DataRow).id;
    if (key == null) throw new Error('app-data-table rows need a uid/id or a rowKey.');
    return key;
  }

  protected readonly trackRow = (_: number, row: T) => this.identity(row);
  protected cell(row: T, key: string): unknown { return (row as Record<string, unknown>)[key]; }
  protected isSelected(row: T): boolean { return this.selectedIds().includes(this.identity(row)); }
  protected actionsFor(row: T): TableRowAction[] { return this.rowActions()?.(row) ?? []; }

  protected asText(v: unknown): CellText | null {
    if (v === null || v === undefined || v === '') return null;
    return typeof v === 'object' ? v as CellText : {text: v as string | number};
  }
  protected asChip(v: unknown): CellChip | null { return (v as CellChip) || null; }
  protected asBar(v: unknown): CellBar | null { return (v as CellBar) || null; }
  protected asAction(v: unknown): CellAction | null { return (v as CellAction) || null; }

  protected onSort(sort: Sort): void {
    // MatSort cycles asc → desc → none; a controlled table has no "none", so it flips back to asc.
    this.sortChange.emit({key: sort.active, direction: sort.direction || 'asc'});
  }

  protected onPage(event: PageEvent): void {
    if (event.pageSize !== this.pageSize()) this.pageSizeChange.emit(event.pageSize);
    else this.pageChange.emit(event.pageIndex + 1);
  }

  protected open(row: T, event?: Event): void {
    if (!this.clickable()) return;
    if (event && event.target !== event.currentTarget) return;
    event?.preventDefault();
    this.rowClick.emit(row);
  }

  protected act(event: Event, row: T, key: string, action: CellAction): void {
    event.stopPropagation();
    this.rowAction.emit({row, key});
    action.onClick?.();
  }

  protected select(row: T, selected: boolean): void {
    const id = this.identity(row), rest = this.selectedIds().filter(x => x !== id);
    this.selectionChange.emit(selected ? [...rest, id] : rest);
  }

  protected selectAll(selected: boolean): void {
    const page = this.rows().map(r => this.identity(r));
    const rest = this.selectedIds().filter(id => !page.includes(id));
    this.selectionChange.emit(selected ? [...rest, ...page] : rest);
  }

  protected flipDirection(): void {
    const key = this.sort()?.key || this.sortable()[0]?.key;
    if (key) this.sortChange.emit({key, direction: this.sort()?.direction === 'asc' ? 'desc' : 'asc'});
  }
}
