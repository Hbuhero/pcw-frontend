import {ChangeDetectionStrategy, Component, computed, ElementRef, HostListener, inject, input, output, signal, TemplateRef} from '@angular/core';
import {NgTemplateOutlet} from '@angular/common';
import {IconComponent} from '../core/icon.component';
import {AvatarComponent, ProgressBarComponent, StatusChipComponent} from '../core/core.components';
import {EmptyDataComponent} from '../feedback/feedback.components';
import {SegmentedComponent} from '../actions/actions.components';
import {band, nf, Tone, toneColor} from '../tone';

const GLASS = `background: var(--color-surface); border: 1px solid var(--color-border);`;

export interface DataColumn {
  key: string; label: string; flex?: number; align?: 'left' | 'right' | 'center'; muted?: boolean; sortable?: boolean;
  hideable?: boolean;
  type?: 'text' | 'chip' | 'bar' | 'action' | 'template';
}
export interface CellText { text: string | number; sub?: string; strong?: boolean; color?: string; }
export interface CellChip { label: string; tone: Tone | string; }
export interface CellAction { label: string; primary?: boolean; disabled?: boolean; onClick?: () => void; }
export interface DataRow { uid?: string; id?: string | number; highlight?: boolean; [key: string]: unknown; }
export interface TableSort { key: string; direction: 'asc' | 'desc'; }
export interface TableRowAction { key: string; label: string; disabled?: boolean; }

/** Controlled table. The host owns search, sorting, one-based paging and row action effects. */
@Component({
  selector: 'ea-data-table', standalone: true,
  imports: [StatusChipComponent, ProgressBarComponent, EmptyDataComponent, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-content select="[header]"/>
    @if (showToolbar()) {
      <div class="table-toolbar">
        <div class="search-controls">
          <input type="search" [attr.aria-label]="'Search ' + label()" [attr.placeholder]="searchPlaceholder()" [value]="searchTerm()"
            (input)="searchChange.emit($any($event.target).value)"/>
          @if (searchTerm()) { <button type="button" class="action" (click)="searchChange.emit('')">Reset</button> }
        </div>
        <div class="toolbar-actions">
          @if (addLabel()) { <button type="button" class="action primary" (click)="add.emit()">+ {{ addLabel() }}</button> }
          <details class="menu columns-menu" (keydown.escape)="closeMenuOnEscape($event)">
            <summary class="action">Columns <span aria-hidden="true">⌄</span></summary>
            <div class="menu-panel">
              <div class="menu-heading">Visible columns</div>
              <div class="menu-shortcuts">
                <button type="button" (click)="setAllColumns(true)">Select all</button>
                <button type="button" (click)="setAllColumns(false)">Unselect all</button>
              </div>
              @for (column of hideableColumns(); track column.key) {
                <label class="column-option"><input type="checkbox" [checked]="isVisible(column.key)"
                  (change)="setColumnVisible(column.key, $any($event.target).checked)"/>{{ column.label }}</label>
              }
            </div>
          </details>
        </div>
      </div>
    }
    <div class="viewport" [class.mobile-cards]="mobileCards()" role="region" [attr.aria-label]="label() + ' table, scroll horizontally if needed'" tabindex="0">
      <table [attr.aria-busy]="loading()">
        <caption class="sr-only">{{ label() }}</caption>
        <thead><tr>
          @if (selectable()) { <th class="selection"><label class="select-target"><input type="checkbox" aria-label="Select all rows on this page"
            [disabled]="loading() || !rows().length" [checked]="allSelected()" [indeterminate]="someSelected() && !allSelected()"
            (change)="selectAll($any($event.target).checked)"/></label></th> }
          @for (c of visibleColumns(); track c.key) {
            <th scope="col" [style.text-align]="c.align || 'left'"
              [attr.aria-sort]="c.sortable ? (sort()?.key === c.key ? (sort()?.direction === 'asc' ? 'ascending' : 'descending') : 'none') : null">
              @if (c.sortable) { <button type="button" class="sort" [disabled]="loading()" (click)="toggleSort(c.key)">
                {{ c.label }} <span aria-hidden="true">{{ sort()?.key === c.key ? (sort()?.direction === 'asc' ? '↑' : '↓') : '↕' }}</span>
              </button> } @else { {{ c.label }} }
              @if (showToolbar() && (c.sortable || c.hideable !== false)) {
                <details class="menu header-menu" (keydown.escape)="closeMenuOnEscape($event)">
                  <summary [attr.aria-label]="'Options for ' + c.label">⋯</summary>
                  <div class="menu-panel">
                    @if (c.sortable) {
                      <button type="button" (click)="chooseSort($event, c.key, 'asc')">Sort ascending</button>
                      <button type="button" (click)="chooseSort($event, c.key, 'desc')">Sort descending</button>
                    }
                    @if (c.hideable !== false) { <button type="button" (click)="hideColumn($event, c.key)">Hide column</button> }
                  </div>
                </details>
              }
            </th>
          }
          @if (rowActions()) { <th scope="col" class="selection">Actions</th> }
        </tr></thead>
        <tbody>
          @if (loading()) {
            @for (n of skeletonRows; track n) { <tr><td [attr.colspan]="columnSpan()"><span class="skeleton"></span></td></tr> }
          } @else if (error()) {
            <tr><td class="state" [attr.colspan]="columnSpan()">
              <p role="alert">{{ error() }}</p><button type="button" class="action" (click)="retry.emit()">Retry</button>
            </td></tr>
          } @else {
            @for (r of rows(); track identity(r)) {
              <tr [class.selected]="selectedIds().includes(identity(r))" [class.clickable]="clickable()" [attr.tabindex]="clickable() ? 0 : null"
                (click)="clickable() && rowClick.emit(r)" (keydown.enter)="openRow($event, r)">
                @if (selectable()) { <td class="selection" (click)="$event.stopPropagation()">
                  <label class="select-target"><input type="checkbox" [attr.aria-label]="'Select row ' + identity(r)" [checked]="selectedIds().includes(identity(r))"
                    (change)="selectRow(r, $any($event.target).checked)"/></label>
                </td> }
                @for (c of visibleColumns(); track c.key) {
                  <td [style.text-align]="c.align || 'left'" [class.numeric]="c.align === 'right'">
                    @switch (c.type) {
                      @case ('chip') { @if (asChip(cell(r, c.key)); as v) { <ea-status-chip [tone]="v.tone">{{ v.label }}</ea-status-chip> } }
                      @case ('bar') { @if (asBar(cell(r, c.key)); as v) { <ea-progress-bar [value]="v.value" [color]="v.color ?? null"/> } }
                      @case ('action') { @if (asAction(cell(r, c.key)); as v) {
                        <button type="button" class="action" [class.primary]="v.primary" [disabled]="v.disabled"
                          (click)="act($event, r, c.key, v)">{{ v.label }}</button>
                      } }
                      @case ('template') {
                        <ng-container [ngTemplateOutlet]="templates()[c.key] || cellTemplate()"
                          [ngTemplateOutletContext]="{$implicit: r, column: c}"/>
                      }
                      @default { @if (asText(cell(r, c.key)); as v) {
                        <span [class.strong]="v.strong" [class.muted]="c.muted">{{ v.text }}</span>
                        @if (v.sub) { <span class="sub">{{ v.sub }}</span> }
                      } @else { <span class="muted">—</span> } }
                    }
                  </td>
                }
                @if (rowActions()) {
                  <td class="selection" (click)="$event.stopPropagation()">
                    @if (actionsFor(r).length) { <ng-container [ngTemplateOutlet]="actionMenu"
                      [ngTemplateOutletContext]="{$implicit: r}"/> }
                  </td>
                }
              </tr>
            } @empty {
              <tr><td class="state" [attr.colspan]="columnSpan()">
                <ea-empty-data [title]="emptyTitle()" [body]="emptyBody()"/>
              </td></tr>
            }
          }
        </tbody>
      </table>
    </div>

    @if(mobileCards()) {
      <div class="cards" [attr.aria-busy]="loading()">
        @if(sortableColumns().length) {
          <div class="mobile-sort"><label>Sort by <select [value]="sort()?.key || ''" [disabled]="loading()"
            (change)="toggleSort($any($event.target).value)">
            @for(column of sortableColumns();track column.key) { <option [value]="column.key">{{ column.label }}</option> }
          </select></label>
          <button type="button" class="action" [disabled]="loading()" (click)="toggleSort(sort()?.key || sortableColumns()[0].key)"
            [attr.aria-label]="'Switch sort direction, currently ' + (sort()?.direction || 'asc')">{{ sort()?.direction === 'desc' ? 'Descending ↓' : 'Ascending ↑' }}</button></div>
        }
        @if(loading()) {
          @for(n of skeletonRows;track n) { <article><span class="skeleton"></span></article> }
        } @else if(error()) {
          <p role="alert">{{ error() }}</p><button type="button" class="action" (click)="retry.emit()">Retry</button>
        } @else {
          @for(r of rows();track identity(r)) {
            <article [class.selected]="selectedIds().includes(identity(r))">
              <div class="card-heading">
                <div>
                  @if (isVisible(cardMetaKey())) { <span class="muted">{{ asText(cell(r,cardMetaKey()))?.text }}</span> }
                  @if (isVisible(cardTitleKey())) { <h3>{{ asText(cell(r,cardTitleKey()))?.text }}</h3> }
                </div>
                @if(selectable()) { <label class="card-select"><input type="checkbox" [attr.aria-label]="'Select ' + (asText(cell(r,cardMetaKey()))?.text || identity(r))" [checked]="selectedIds().includes(identity(r))"
                  (change)="selectRow(r,$any($event.target).checked)"/><span>Select</span></label> }
              </div>
              @for(c of visibleColumns();track c.key) {
                @if(c.key !== cardTitleKey() && c.key !== cardMetaKey()) {
                  <div class="card-field" [class.card-action]="c.type === 'action'">
                    @if(c.type !== 'action') { <span class="muted">{{ c.label }}</span> }
                    @switch(c.type) {
                      @case('template') { <ng-container [ngTemplateOutlet]="templates()[c.key] || cellTemplate()" [ngTemplateOutletContext]="{$implicit:r,column:c}"/> }
                      @case('chip') { @if(asChip(cell(r,c.key));as v) { <ea-status-chip [tone]="v.tone">{{ v.label }}</ea-status-chip> } }
                      @case('bar') { @if(asBar(cell(r,c.key));as v) { <ea-progress-bar [value]="v.value" [color]="v.color ?? null"/> } }
                      @case('action') { @if(asAction(cell(r,c.key));as v) { <button type="button" class="action" [disabled]="v.disabled" (click)="act($event,r,c.key,v)">{{ v.label }}</button> } }
                      @default { <span>{{ asText(cell(r,c.key))?.text || '—' }}</span> }
                    }
                  </div>
                }
              }
              @if (actionsFor(r).length) {
                <div class="card-field card-action"><ng-container [ngTemplateOutlet]="actionMenu"
                  [ngTemplateOutletContext]="{$implicit: r}"/></div>
              }
              @if(clickable() && !hasActions() && !actionsFor(r).length) { <button type="button" class="action" (click)="rowClick.emit(r)">Open record</button> }
            </article>
          } @empty { <ea-empty-data [title]="emptyTitle()" [body]="emptyBody()"/> }
        }
      </div>
    }
    @if (loading()) { <p class="sr-only" role="status">Loading {{ label() }}</p> }
    <ng-template #actionMenu let-row>
      <details class="menu row-menu" (click)="$event.stopPropagation()" (keydown.escape)="closeMenuOnEscape($event)">
        <summary class="action" [attr.aria-label]="'Actions for row ' + identity(row)">⋯</summary>
        <div class="menu-panel">
          @for (item of actionsFor(row); track item.key) {
            <button type="button" [disabled]="item.disabled" (click)="chooseRowAction($event, row, item)">{{ item.label }}</button>
          }
        </div>
      </details>
    </ng-template>
    @if (total() !== null) {
      <nav class="pagination" aria-label="Table pagination">
        @if (showToolbar()) {
          @if (selectable()) { <span class="selection-count">{{ selectedOnPage() }} of {{ rows().length }} row(s) selected on this page</span> }
          <label class="page-size">Rows per page <select [value]="pageSize()" [disabled]="loading()"
            (change)="pageSizeChange.emit(+$any($event.target).value)">
            @for (size of pageSizeOptions(); track size) { <option [value]="size">{{ size }}</option> }
          </select></label>
        }
        <span aria-live="polite">{{ total() }} records · Page {{ page() }} of {{ pages() }}</span>
        @if (showToolbar()) { <button type="button" class="action" aria-label="First page" [disabled]="loading() || page() <= 1" (click)="pageChange.emit(1)">«</button> }
        <button type="button" class="action" [disabled]="loading() || page() <= 1" (click)="pageChange.emit(page() - 1)">Previous</button>
        <button type="button" class="action" [disabled]="loading() || page() >= pages()" (click)="pageChange.emit(page() + 1)">Next</button>
        @if (showToolbar()) { <button type="button" class="action" aria-label="Last page" [disabled]="loading() || page() >= pages()" (click)="pageChange.emit(pages())">»</button> }
      </nav>
    }
    <ng-content/>
  `,
  styles: [`
    :host { display:block; min-width:0; border:1px solid var(--color-border); border-radius:12px; background:var(--color-surface); }
    .table-toolbar { display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap; padding:14px 16px; border-bottom:1px solid var(--color-border); }
    .search-controls,.toolbar-actions,.menu-shortcuts { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
    .search-controls input { min-height:40px; width:min(300px,70vw); padding:8px 12px; border:1px solid var(--color-border-control); border-radius:8px; background:var(--color-surface); color:var(--color-text); font:14px var(--font); }
    .menu { position:relative; } .menu summary { display:inline-flex; align-items:center; gap:8px; cursor:pointer; list-style:none; }
    .menu summary::-webkit-details-marker { display:none; }
    .menu-panel { display:grid; gap:2px; min-width:180px; padding:8px; border:1px solid var(--color-border); border-radius:8px; background:var(--color-surface); box-shadow:var(--shadow-popover); text-align:left; }
    .columns-menu .menu-panel { position:absolute; top:calc(100% + 4px); right:0; z-index:10; max-height:320px; overflow:auto; }
    .menu-panel button { min-height:36px; padding:7px 8px; border:0; border-radius:5px; background:transparent; color:var(--color-text); text-align:left; font:13px var(--font); cursor:pointer; }
    .menu-panel button:hover:not(:disabled) { background:var(--color-surface-subtle); }
    .menu-panel button:disabled { opacity:.5; cursor:not-allowed; }
    .menu summary:focus-visible,.menu-panel button:focus-visible,.table-toolbar input:focus-visible,.page-size select:focus-visible { outline:3px solid var(--color-focus); outline-offset:2px; }
    .menu-heading { padding:4px 8px; font-size:12px; font-weight:600; color:var(--color-text-secondary); }
    .menu-shortcuts button { flex:1; white-space:nowrap; }
    .column-option { display:flex; align-items:center; gap:9px; min-height:36px; padding:4px 8px; cursor:pointer; font-size:13px; }
    .header-menu { display:inline-block; margin-left:6px; vertical-align:middle; }
    .header-menu summary { min-width:32px; min-height:32px; justify-content:center; border-radius:5px; }
    .header-menu .menu-panel { position:absolute; top:calc(100% + 4px); right:0; z-index:5; }
    .row-menu .menu-panel { position:static; }
    .row-menu summary { min-width:40px; justify-content:center; }
    .viewport { overflow:auto; } table { border-collapse:collapse; width:100%; font-size:14px; }
    th,td { padding:6px 16px; border-bottom:1px solid var(--color-border); vertical-align:middle; }
    th { font-size:12px; line-height:18px; font-weight:600; background:var(--color-surface-subtle); white-space:nowrap; color:var(--color-text-secondary); }
    td { height:56px; } .numeric { font-variant-numeric:tabular-nums; white-space:nowrap; }
    .selection { width:56px; } .select-target { display:inline-flex; align-items:center; justify-content:center; width:44px; min-height:44px; cursor:pointer; } input[type=checkbox] { width:20px; height:20px; accent-color:var(--color-accent); cursor:pointer; }
    tr.selected { background:var(--color-accent-soft); } tr.clickable { cursor:pointer; } tr.clickable:hover { background:var(--color-surface-subtle); }
    .sort { min-height:44px; padding:0; border:0; background:transparent; color:inherit; font:inherit; cursor:pointer; }
    .sort span { margin-left:8px; } .strong { font-weight:600; } .muted,.sub { color:var(--color-text-secondary); }
    .sub { display:block; font-size:12px; margin-top:4px; } .action { min-height:44px; padding:8px 16px; border:1px solid var(--color-border-control); border-radius:8px; background:var(--color-surface); font:500 14px var(--font); color:var(--color-text); cursor:pointer; }
    .action.primary { background:var(--color-accent); color:var(--color-on-accent); border-color:var(--color-accent); }
    button:disabled { opacity:.55; cursor:not-allowed; } .pagination { padding:16px; display:flex; align-items:center; justify-content:flex-end; gap:8px; flex-wrap:wrap; }
    .pagination span { color:var(--color-text-secondary); } .pagination .selection-count { margin-right:auto; }
    .page-size { display:flex; align-items:center; gap:8px; color:var(--color-text-secondary); font-size:13px; }
    .page-size select { min-height:40px; border:1px solid var(--color-border-control); border-radius:8px; padding:6px; background:var(--color-surface); color:var(--color-text); }
    .state { padding:24px; text-align:center; }
    .skeleton { display:block; height:16px; width:70%; background:var(--color-border); border-radius:4px; }
    .cards { display:none; } .cards article { padding:16px; border-bottom:1px solid var(--color-border); }
    .cards article.selected { background:var(--color-accent-soft); } .card-heading { display:flex; gap:16px; justify-content:space-between; align-items:flex-start; }
    .card-heading h3 { margin:4px 0 0; font-size:16px; line-height:24px; font-weight:500; overflow-wrap:anywhere; }
    .card-select { display:flex; align-items:center; gap:8px; min-height:44px; cursor:pointer; flex-shrink:0; }
    .card-field { display:flex; justify-content:space-between; align-items:center; gap:16px; margin-top:16px; }
    .card-action { justify-content:flex-start; } .mobile-sort { display:flex; gap:8px; flex-wrap:wrap; padding:16px; background:var(--color-surface-subtle); border-bottom:1px solid var(--color-border); }
    .mobile-sort label { display:flex; align-items:center; gap:8px; } .mobile-sort select { min-height:44px; border:1px solid var(--color-border-control); border-radius:8px; padding:8px; background:var(--color-surface); color:var(--color-text); font-size:16px; }
    @media(max-width:767px) { .viewport.mobile-cards { display:none; } .cards { display:block; } .table-toolbar>* { width:100%; } .toolbar-actions { justify-content:space-between; } }
    .sr-only { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; }
  `],
})
export class DataTableComponent<T extends object = DataRow> {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly columns = input<DataColumn[]>([]); readonly rows = input<T[]>([]);
  readonly rowKey = input<((row: T) => string | number) | null>(null);
  readonly mobileCards=input(false); readonly cardTitleKey=input('name'); readonly cardMetaKey=input('code');
  /** Show optional controls; the host supplies their values and applies emitted changes. */
  readonly showToolbar = input(false);
  readonly searchTerm = input(''); readonly searchPlaceholder = input('Search...');
  readonly searchChange = output<string>();
  readonly addLabel = input(''); readonly add = output<void>();
  readonly visibleColumnKeys = input<string[] | null>(null);
  readonly columnVisibilityChange = output<string[]>();
  readonly pageSizeOptions = input<number[]>([10, 20, 30, 40, 50]);
  readonly pageSizeChange = output<number>();
  readonly rowActions = input<((row: T) => TableRowAction[]) | null>(null);
  readonly menuAction = output<{row: T; action: string}>();
  protected readonly visibleColumns = computed(() => this.columns().filter(column =>
    column.hideable === false || this.visibleColumnKeys() === null || this.visibleColumnKeys()!.includes(column.key)));
  protected readonly hideableColumns = computed(() => this.columns().filter(column => column.hideable !== false));
  protected readonly sortableColumns=computed(()=>this.visibleColumns().filter(column=>column.sortable));
  protected readonly hasActions=computed(()=>this.columns().some(column=>column.type==='action'));
  readonly label = input('Records'); readonly clickable = input(false); readonly loading = input(false);
  readonly error = input<string | null>(null); readonly retry = output<void>();
  readonly emptyTitle = input('No records'); readonly emptyBody = input('No records match this view.');
  readonly cellTemplate = input<TemplateRef<unknown> | null>(null);
  readonly templates = input<Record<string, TemplateRef<unknown>>>({});
  readonly rowClick = output<T>(); readonly rowAction = output<{row: T; key: string}>();
  readonly selectable = input(false); readonly selectedIds = input<Array<string | number>>([]);
  readonly selectionChange = output<Array<string | number>>();
  readonly sort = input<TableSort | null>(null); readonly sortChange = output<TableSort>();
  readonly page = input(1); readonly pageSize = input(10); readonly total = input<number | null>(null);
  readonly pageChange = output<number>();
  protected readonly skeletonRows = [0,1,2,3];
  protected readonly pages = computed(() => Math.max(1, Math.ceil((this.total() ?? 0) / Math.max(1, this.pageSize()))));
  protected readonly columnSpan = computed(() => Math.max(1, this.visibleColumns().length +
    (this.selectable() ? 1 : 0) + (this.rowActions() ? 1 : 0)));
  protected readonly selectedOnPage = computed(() => this.rows().filter(row => this.selectedIds().includes(this.identity(row))).length);
  protected readonly allSelected = computed(() => !!this.rows().length && this.rows().every(r => this.selectedIds().includes(this.identity(r))));
  protected readonly someSelected = computed(() => this.rows().some(r => this.selectedIds().includes(this.identity(r))));
  identity(row: T): string | number {
    const key = this.rowKey()?.(row) ?? (row as DataRow).uid ?? (row as DataRow).id;
    if (key == null) throw new Error('DataTable rows require a stable uid/id or rowKey.');
    return key;
  }
  cell(row: T, key: string): unknown { return (row as Record<string, unknown>)[key]; }
  toggleSort(key: string): void { this.sortChange.emit({key, direction:this.sort()?.key === key && this.sort()?.direction === 'asc' ? 'desc' : 'asc'}); }
  chooseSort(event: MouseEvent, key: string, direction: TableSort['direction']): void {
    this.sortChange.emit({key, direction});
    this.closeMenu(event);
  }
  isVisible(key: string): boolean {
    return !this.columns().some(column => column.key === key) ||
      this.visibleColumns().some(column => column.key === key);
  }
  setColumnVisible(key: string, visible: boolean): void {
    const current = this.visibleColumns().map(column => column.key);
    this.columnVisibilityChange.emit(visible ? [...current, key] : current.filter(column => column !== key));
  }
  setAllColumns(visible: boolean): void {
    this.columnVisibilityChange.emit(visible ? this.columns().map(column => column.key) :
      this.columns().filter(column => column.hideable === false).map(column => column.key));
  }
  hideColumn(event: MouseEvent, key: string): void {
    this.setColumnVisible(key, false);
    this.closeMenu(event);
  }
  actionsFor(row: T): TableRowAction[] { return this.rowActions()?.(row) || []; }
  chooseRowAction(event: MouseEvent, row: T, item: TableRowAction): void {
    event.stopPropagation();
    this.menuAction.emit({row, action: item.key});
    this.closeMenu(event);
  }
  private closeMenu(event: Event): void {
    const menu = (event.currentTarget as HTMLElement).closest('details');
    menu?.removeAttribute('open');
    menu?.querySelector<HTMLElement>('summary')?.focus();
  }
  closeMenuOnEscape(event: Event): void {
    this.closeMenu(event);
    event.stopPropagation();
  }
  @HostListener('document:click', ['$event'])
  closeMenusOutside(event: MouseEvent): void {
    const target = event.target as Node;
    this.host.nativeElement.querySelectorAll<HTMLDetailsElement>('details.menu[open]').forEach(menu => {
      if (!menu.contains(target)) menu.open = false;
    });
  }
  selectRow(row: T, selected: boolean): void {
    const key = this.identity(row), ids = this.selectedIds().filter(id => id !== key);
    this.selectionChange.emit(selected ? [...ids, key] : ids);
  }
  selectAll(selected: boolean): void {
    const pageKeys = this.rows().map(r => this.identity(r));
    const ids = this.selectedIds().filter(id => !pageKeys.includes(id));
    this.selectionChange.emit(selected ? [...ids, ...pageKeys] : ids);
  }
  openRow(event: Event, row: T): void {
    if (event.target === event.currentTarget && this.clickable()) { event.preventDefault(); this.rowClick.emit(row); }
  }
  asText(v: unknown): CellText | null { return v == null || v === '' ? null : typeof v === 'object' ? v as CellText : {text: v as string}; }
  asChip(v: unknown): CellChip | null { return v as CellChip || null; }
  asBar(v: unknown): {value:number; color?:string} | null { return v as {value:number; color?:string} || null; }
  asAction(v: unknown): CellAction | null { return v as CellAction || null; }
  act(event: MouseEvent, row: T, key: string, action: CellAction): void {
    event.stopPropagation(); this.rowAction.emit({row,key}); action.onClick?.();
  }
}

export interface LeagueRow<T = unknown> {
  code?: string;
  name: string;
  meta?: string;
  staff: number;
  absent: number;
  pct: number;
  node?: T;
}

const SORTS = [
  {value: 'worst', label: 'Worst first'},
  {value: 'best', label: 'Best first'},
  {value: 'size', label: 'Largest'},
];

/** Ranked scope table with compliance bars; rows under the floor get a rose wash. */
@Component({
  selector: 'ea-league-table',
  standalone: true,
  imports: [IconComponent, ProgressBarComponent, SegmentedComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="top">
      <div>
        <div class="title">{{ title() }}</div>
        @if (sub()) { <div class="sub">{{ sub() }}</div> }
      </div>
      <ea-segmented [options]="sorts" [value]="sort()" (valueChange)="sort.set($any($event))"/>
    </div>
    <div class="head">
      <div class="rank"></div>
      <div class="h name">{{ colName() }}</div>
      <div class="h staff">STAFF</div>
      <div class="h absent">ABSENT</div>
      <div class="h comp">COMPLIANCE</div>
      <div class="chev"></div>
    </div>
    @for (r of sorted(); track r.code || r.name; let i = $index) {
      <div class="row" [class.alert]="r.pct < floor()" (click)="rowClick.emit(r)">
        <div class="rank">{{ pad(i + 1) }}</div>
        <div class="name">
          <div class="n">{{ r.name }}</div>
          @if (r.meta) { <div class="m">{{ r.meta }}</div> }
        </div>
        <div class="staff">{{ nf(r.staff) }}</div>
        <div class="absent">{{ nf(r.absent) }}</div>
        <div class="comp"><ea-progress-bar [value]="r.pct" [color]="band(r.pct, floor())"/></div>
        <ea-icon name="chevronRight" [size]="14" color="var(--text-4)" [stroke]="2.4"/>
      </div>
    }
  `,
  styles: [`
    :host { display: block; ${GLASS} border-radius: var(--r-card); overflow: hidden; min-width: 0; }
    .top { padding: 18px 22px 13px; display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; }
    .title { font-size: 14.5px; font-weight: 700; }
    .sub { font-size: 11.5px; font-weight: 500; color: var(--text-3); margin-top: 3px; }
    .head {
      display: flex; align-items: center; gap: 12px; padding: 8px 22px; background: var(--glass-2);
      border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule);
    }
    .h { font-size: 9.5px; font-weight: 700; letter-spacing: 1px; color: var(--text-4); }
    .rank { width: 24px; font-size: 11.5px; font-weight: 800; color: var(--text-4); }
    .name { flex: 2.6; min-width: 0; }
    .staff { width: 74px; text-align: right; }
    .absent { width: 70px; text-align: right; }
    .comp { flex: 1.8; display: flex; min-width: 0; text-align: right; }
    .head .comp { display: block; }
    .chev { width: 18px; }
    .row { display: flex; align-items: center; gap: 12px; padding: 12px 22px; border-bottom: 1px solid var(--rule); cursor: pointer; }
    .row:hover { background: var(--glass-hi); }
    .row.alert { background: color-mix(in oklab, var(--rose) 6%, transparent); }
    .n { font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .m { font-size: 11px; font-weight: 500; color: var(--text-3); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .row .staff { font-size: 12.5px; font-weight: 600; color: var(--text-2); }
    .row .absent { font-size: 12.5px; font-weight: 700; color: var(--rose); }
  `],
})
export class LeagueTableComponent<T = unknown> {
  readonly title = input('');
  readonly sub = input<string | null>('Select a row to open that scope. Everything below follows it.');
  readonly colName = input('MINISTRY');
  readonly rows = input<LeagueRow<T>[]>([]);
  readonly floor = input(85);
  readonly rowClick = output<LeagueRow<T>>();
  protected readonly sort = signal('worst');
  protected readonly sorts = SORTS;
  protected readonly nf = nf;
  protected readonly band = band;
  protected readonly sorted = computed(() => {
    const s = this.sort();
    return this.rows().slice().sort((a, b) => (s === 'size' ? b.staff - a.staff : s === 'best' ? b.pct - a.pct : a.pct - b.pct));
  });
  protected pad(n: number): string {
    return String(n).padStart(2, '0');
  }
}

export interface ConfigRow {
  title: string;
  sub?: string;
  value?: string;
  chip?: CellChip | null;
  action?: string;
  [key: string]: unknown;
}

/** Settings list: title + sub, value or chip, and an Edit / View / Generate pill. */
@Component({
  selector: 'ea-config-list',
  standalone: true,
  imports: [IconComponent, StatusChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="top">
      <div>
        <div class="title">{{ title() }}</div>
        @if (sub()) { <div class="sub">{{ sub() }}</div> }
      </div>
      @if (readOnly()) {
        <div class="lock">
          <ea-icon name="lock" [size]="13" color="var(--text-3)" [stroke]="2.2"/>
          <span>{{ readOnlyNote() }}</span>
        </div>
      }
    </div>
    @for (r of rows(); track $index) {
      <div class="row" (click)="rowClick.emit(r)">
        <div class="body">
          <div class="t">{{ r.title }}</div>
          @if (r.sub) { <div class="s">{{ r.sub }}</div> }
        </div>
        @if (r.value) { <div class="v">{{ r.value }}</div> }
        @if (r.chip) { <ea-status-chip size="lg" [tone]="r.chip.tone">{{ r.chip.label }}</ea-status-chip> }
        <div class="act">{{ r.action || (readOnly() ? 'View' : 'Edit') }}</div>
      </div>
    }
  `,
  styles: [`
    :host { display: block; ${GLASS} border-radius: var(--r-card); overflow: hidden; min-width: 0; }
    .top { padding: 18px 22px; display: flex; align-items: center; justify-content: space-between; gap: 18px; border-bottom: 1px solid var(--rule); }
    .title { font-size: 14.5px; font-weight: 700; }
    .sub { font-size: 11.5px; font-weight: 500; color: var(--text-3); margin-top: 3px; }
    .lock { display: flex; align-items: center; gap: 7px; padding: 8px 14px; border-radius: var(--r-pill); background: var(--track); }
    .lock span { font-size: 11.5px; font-weight: 700; color: var(--text-3); }
    .row { display: flex; align-items: center; gap: 16px; padding: 15px 22px; border-bottom: 1px solid var(--rule); cursor: pointer; }
    .row:hover { background: var(--glass-hi); }
    .body { flex: 1; min-width: 0; }
    .t { font-size: 13.5px; font-weight: 700; }
    .s { font-size: 11.5px; font-weight: 500; color: var(--text-3); margin-top: 3px; line-height: 1.5; }
    .v { font-size: 14px; font-weight: 700; text-align: right; flex-shrink: 0; }
    .act {
      padding: 8px 15px; border-radius: var(--r-pill); background: var(--glass-2); border: 1px solid var(--glass-border);
      font-size: 12px; font-weight: 700; flex-shrink: 0;
    }
  `],
})
export class ConfigListComponent {
  readonly title = input('');
  readonly sub = input<string | null>(null);
  readonly readOnly = input(false);
  readonly readOnlyNote = input('View only for your role');
  readonly rows = input<ConfigRow[]>([]);
  readonly rowClick = output<ConfigRow>();
}

export interface PermissionRow {
  key: string;
  short: string;
  name: string;
  scope: string;
  /** 0 none, 1 view, 2 manage per capability. */
  levels: number[];
}

/** Role template x capability grid: Manage (accent), View (track), – (none). */
@Component({
  selector: 'ea-permission-matrix',
  standalone: true,
  imports: [AvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head">
      <div class="first">{{ firstCol() }}</div>
      @for (c of caps(); track c) { <div class="cap">{{ c }}</div> }
    </div>
    @for (r of rows(); track r.key) {
      <div class="row" [class.on]="r.key === activeKey()" (click)="rowClick.emit(r)">
        <div class="first role">
          <ea-avatar variant="code" [size]="26" [initials]="r.short" [active]="r.key === activeKey()"/>
          <div class="who">
            <div class="n">{{ r.name }}</div>
            <div class="sc">{{ r.scope }}</div>
          </div>
        </div>
        @for (l of r.levels; track $index) {
          <div class="cell"><span class="lv" [class.l1]="l === 1" [class.l2]="l === 2">{{ l === 2 ? 'Manage' : l === 1 ? 'View' : '–' }}</span></div>
        }
      </div>
    }
  `,
  styles: [`
    :host {
      display: block; background: var(--glass); border: 1px solid var(--glass-border);
      backdrop-filter: blur(var(--blur-card)); -webkit-backdrop-filter: blur(var(--blur-card));
      border-radius: var(--r-card); overflow: hidden;
    }
    .head { display: flex; align-items: flex-end; gap: 10px; padding: 12px 22px; background: var(--glass-2); border-bottom: 1px solid var(--rule); }
    .first { flex: 2.4; min-width: 0; }
    .head .first { font-size: 9.5px; font-weight: 700; letter-spacing: 1px; color: var(--text-4); }
    .cap { flex: 1; text-align: center; font-size: 9px; font-weight: 700; letter-spacing: .4px; color: var(--text-4); line-height: 1.3; }
    .row { display: flex; align-items: center; gap: 10px; padding: 13px 22px; border-bottom: 1px solid var(--rule); cursor: pointer; }
    .row.on { background: color-mix(in oklab, var(--accent) 8%, transparent); }
    .role { display: flex; align-items: center; gap: 10px; }
    .who { min-width: 0; }
    .n { font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sc { font-size: 10.5px; font-weight: 600; color: var(--text-4); margin-top: 2px; }
    .cell { flex: 1; display: flex; align-items: center; justify-content: center; }
    .lv { font-size: 10.5px; font-weight: 700; padding: 3px 9px; border-radius: var(--r-pill); color: var(--text-4); }
    .lv.l1 { color: var(--text-2); background: var(--track); }
    .lv.l2 { color: var(--accent-on); background: var(--accent); }
  `],
})
export class PermissionMatrixComponent {
  readonly caps = input<string[]>([]);
  readonly rows = input<PermissionRow[]>([]);
  readonly activeKey = input<string | null>(null);
  readonly firstCol = input('ROLE TEMPLATE');
  readonly rowClick = output<PermissionRow>();
}

export interface FeedItem {
  title: string;
  sub?: string;
  value?: string;
  tone?: Tone | string;
  icon?: string;
  kind?: string;
  [key: string]: unknown;
}

/** Activity / exception feed: tinted icon tile, title, sub-line, tone value. */
@Component({
  selector: 'ea-feed-list',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="top">
      <div class="title">{{ title() }}</div>
      @if (sub()) { <div class="sub">{{ sub() }}</div> }
    </div>
    @for (f of items(); track $index) {
      <div class="row" [style.--tone]="color(f)" [class.neutral]="isNeutral(f)" (click)="itemClick.emit(f)">
        <div class="ico"><ea-icon [name]="f.icon || 'alert'" [size]="15" [color]="color(f)" [stroke]="2.2"/></div>
        <div class="body">
          <div class="t">{{ f.title }}</div>
          @if (f.sub) { <div class="s">{{ f.sub }}</div> }
        </div>
        @if (f.value) { <div class="v">{{ f.value }}</div> }
      </div>
    }
    @if (!items().length) { <div class="empty">{{ emptyText() }}</div> }
  `,
  styles: [`
    :host { display: block; ${GLASS} border-radius: var(--r-card); overflow: hidden; min-width: 0; }
    .top { padding: 18px 20px 14px; }
    .title { font-size: 14.5px; font-weight: 700; }
    .sub { font-size: 11.5px; font-weight: 500; color: var(--text-3); margin-top: 3px; }
    .row { display: flex; align-items: flex-start; gap: 12px; padding: 13px 20px; border-top: 1px solid var(--rule); cursor: pointer; }
    .row:hover { background: var(--glass-hi); }
    .ico {
      width: 30px; height: 30px; border-radius: var(--r-icon); flex-shrink: 0; display: flex; align-items: center; justify-content: center;
      background: color-mix(in oklab, var(--tone) 16%, transparent);
    }
    .row.neutral .ico { background: var(--track); }
    .body { flex: 1; min-width: 0; }
    .t { font-size: 12.5px; font-weight: 700; line-height: 1.35; }
    .s { font-size: 11px; font-weight: 500; color: var(--text-3); margin-top: 3px; line-height: 1.4; }
    .v { font-size: 11px; font-weight: 700; color: var(--tone); flex-shrink: 0; }
    .empty { padding: 22px 20px; border-top: 1px solid var(--rule); font-size: 12.5px; font-weight: 500; color: var(--text-3); }
  `],
})
export class FeedListComponent {
  readonly title = input('');
  readonly sub = input<string | null>(null);
  readonly items = input<FeedItem[]>([]);
  readonly emptyText = input('Nothing waiting on you.');
  readonly itemClick = output<FeedItem>();

  protected isNeutral(f: FeedItem): boolean {
    return !f.tone || f.tone === 'neutral';
  }

  protected color(f: FeedItem): string {
    return this.isNeutral(f) ? 'var(--text-2)' : toneColor(f.tone);
  }
}
