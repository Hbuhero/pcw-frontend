import {Component, EventEmitter, inject, Input, OnChanges, OnInit, Output, SimpleChanges} from '@angular/core';
import {UntypedFormGroup} from '@angular/forms';
import {FieldConfig} from '../../dynamic-forms-components/field.interface';
import {DynamicFormService} from '../../dynamic-forms-components/dynamic-form.service';
import {TableColumn} from '../paginated-data-table/paginated-table-configuration.model';
import {TableConf} from '../paginated-data-table-configs/paginated-data-table-configs.component';

export type ExportFormat = 'excel' | 'pdf' | 'word';

/**
 * Data table header band: title and sub-line, search pill, filter popover (dynamic form),
 * select mode, export menu, table settings and one primary action.
 */
@Component({
  selector: 'ea-table-toolbar',
  standalone: false,
  template: `
    @if (tableTitle || subTitle) {
      <div class="titles">
        <div class="title">{{ tableTitle }}<ng-content select="[title]"/></div>
        @if (subTitle) { <div class="sub">{{ subTitle }}</div> }
      </div>
    }
    <div class="tools">
      @if (showSearch) {
        <ea-search-field [placeholder]="searchPlaceholder" width="260px"
                         [ngModel]="searchTerm" (ngModelChange)="searchTerm = $event; searchTermChange.emit($event)"/>
      }
      @if (showFilters && filterFields?.length) {
        <ea-button variant="ghost" size="sm" icon="filter" [matMenuTriggerFor]="filterMenu">Filter</ea-button>
        <mat-menu #filterMenu="matMenu" class="ea-wide-menu">
          <div class="filters" (click)="$event.stopPropagation()" (keydown)="$event.stopPropagation()">
            <div class="kicker">TABLE FILTERS</div>
            <main-dynamic-form [fields]="filterFields" [loading]="false" [showRequiredTitle]="false" [form]="form"
                               [hideSave]="true"/>
            <div class="row">
              <ea-button size="sm" [block]="true" (pressed)="apply()">Apply filters</ea-button>
              <ea-button size="sm" variant="secondary" (pressed)="reset()">Reset</ea-button>
            </div>
          </div>
        </mat-menu>
      }
      @if (!isSelectionMode) {
        @if (showSelect) {
          <ea-button variant="ghost" size="sm" icon="check" (pressed)="onSelectModeToggle.emit(true)">Select</ea-button>
        }
        @if (showExportButton) {
          <ea-button variant="ghost" size="sm" icon="download" [matMenuTriggerFor]="exportMenu">Export</ea-button>
          <mat-menu #exportMenu="matMenu">
            <button mat-menu-item [matMenuTriggerFor]="pageMenu">This page</button>
            <button mat-menu-item [matMenuTriggerFor]="allMenu">All records in scope</button>
          </mat-menu>
          <mat-menu #pageMenu="matMenu">
            @for (f of formats; track f.value) {
              <button mat-menu-item (click)="onExport.emit({format: f.value, allData: false})">{{ f.label }}</button>
            }
          </mat-menu>
          <mat-menu #allMenu="matMenu">
            @for (f of formats; track f.value) {
              <button mat-menu-item (click)="onExport.emit({format: f.value, allData: true})">{{ f.label }}</button>
            }
          </mat-menu>
        }
      } @else {
        <ea-button variant="ghost" size="sm" icon="check" (pressed)="onSelectAll.emit()">Select all</ea-button>
        <ea-button variant="soft" tone="rose" size="sm" icon="trash" (pressed)="onDeleteSelected.emit()">Delete</ea-button>
        <ea-button variant="secondary" size="sm" (pressed)="onSelectModeToggle.emit(false)">Cancel</ea-button>
      }
      @if (tableColumns?.length) {
        <app-paginated-data-table-configs [tableColumns]="tableColumns" [selectedTableColumns]="selectedTableColumns"
                                          (tableConfigs)="tableConfigs.emit($event)"/>
      }
      <ng-content select="[action]"/>
      @if (primaryActionLabel && !isSelectionMode) {
        <ea-button size="md" icon="plus" (pressed)="onPrimaryAction.emit()">{{ primaryActionLabel }}</ea-button>
      }
    </div>
  `,
  styles: [`
    :host {
      display: flex; align-items: center; gap: 16px; flex-wrap: wrap; padding: 18px 22px 14px;
    }
    .titles { min-width: 0; flex: 1; }
    .title { font-size: 14.5px; font-weight: 700; }
    .sub { font-size: 11.5px; font-weight: 500; color: var(--text-3); margin-top: 3px; }
    .tools { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .filters { padding: 12px; width: 380px; display: flex; flex-direction: column; gap: 12px; }
    .kicker { font-size: 9.5px; font-weight: 700; letter-spacing: 1.1px; color: var(--text-4); }
    .row { display: flex; gap: 8px; }
  `],
})
export class TableToolbarComponent implements OnInit, OnChanges {
  @Input() searchPlaceholder = 'Search';
  @Input() filterFields: FieldConfig[] = [];
  @Input() tableColumns: TableColumn[];
  @Input() selectedTableColumns: string[];
  @Input() tableTitle = '';
  @Input() subTitle = '';
  @Input() primaryActionLabel = '';
  @Input() showSearch = true;
  @Input() showFilters = true;
  @Input() showSelect = true;
  @Input() showExportButton = false;
  @Input() searchTerm = '';
  @Input() isSelectionMode = false;

  @Output() onPrimaryAction = new EventEmitter<void>();
  @Output() searchTermChange = new EventEmitter<string>();
  @Output() filtersChange = new EventEmitter<any>();
  @Output() onExport = new EventEmitter<{format: ExportFormat; allData: boolean}>();
  @Output() onSelectModeToggle = new EventEmitter<boolean>();
  @Output() onSelectAll = new EventEmitter<void>();
  @Output() onDeleteSelected = new EventEmitter<void>();
  @Output() tableConfigs = new EventEmitter<TableConf>();
  @Output() applyFiltersEvent = new EventEmitter<void>();
  @Output() resetFiltersEvent = new EventEmitter<void>();

  protected readonly formats: {value: ExportFormat; label: string}[] = [
    {value: 'excel', label: 'Excel workbook'}, {value: 'pdf', label: 'PDF document'}, {value: 'word', label: 'Word document'},
  ];
  protected form: UntypedFormGroup;
  private readonly dynamicFormService = inject(DynamicFormService);

  ngOnInit(): void {
    this.form = this.dynamicFormService.createControl(this.filterFields || [], {});
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['filterFields']) this.form = this.dynamicFormService.createControl(this.filterFields || [], {});
  }

  protected apply(): void {
    this.filtersChange.emit(this.form.value);
    this.applyFiltersEvent.emit();
  }

  protected reset(): void {
    this.form.reset();
    this.filtersChange.emit(this.form.value);
    this.resetFiltersEvent.emit();
  }
}
