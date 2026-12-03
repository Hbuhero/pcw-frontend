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
  selector: 'app-table-toolbar',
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
        <app-search-field class="toolbar-search" [placeholder]="searchPlaceholder"
                          [value]="searchTerm" (valueChange)="searchTerm = $event; searchTermChange.emit($event)"/>
      }
      @if (showFilters && filterFields?.length) {
        <button mat-button type="button" class="compact" [matMenuTriggerFor]="filterMenu"><mat-icon svgIcon="filter"/>Filter</button>
        <mat-menu #filterMenu="matMenu" class="ea-wide-menu">
          <div class="filters" (click)="$event.stopPropagation()" (keydown)="$event.stopPropagation()">
            <div class="kicker">TABLE FILTERS</div>
            <main-dynamic-form [fields]="filterFields" [loading]="false" [showRequiredTitle]="false" [form]="form"
                               [hideSave]="true"/>
            <div class="row">
              <button mat-flat-button type="button" class="compact block" (click)="apply()">Apply filters</button>
              <button mat-stroked-button type="button" class="compact" (click)="reset()">Reset</button>
            </div>
          </div>
        </mat-menu>
      }
      @if (!isSelectionMode) {
        @if (showSelect) {
          <button mat-button type="button" class="compact" (click)="onSelectModeToggle.emit(true)"><mat-icon svgIcon="check"/>Select</button>
        }
        @if (showExportButton) {
          <button mat-button type="button" class="compact" [matMenuTriggerFor]="exportMenu"><mat-icon svgIcon="download"/>Export</button>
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
        <button mat-button type="button" class="compact" (click)="onSelectAll.emit()"><mat-icon svgIcon="check"/>Select all</button>
        <button mat-stroked-button type="button" color="warn" class="compact" (click)="onDeleteSelected.emit()"><mat-icon svgIcon="trash"/>Delete</button>
        <button mat-stroked-button type="button" class="compact" (click)="onSelectModeToggle.emit(false)">Cancel</button>
      }
      @if (tableColumns?.length) {
        <app-paginated-data-table-configs [tableColumns]="tableColumns" [selectedTableColumns]="selectedTableColumns"
                                          (tableConfigs)="tableConfigs.emit($event)"/>
      }
      <ng-content select="[action]"/>
      @if (primaryActionLabel && !isSelectionMode) {
        <button mat-flat-button type="button" (click)="onPrimaryAction.emit()"><mat-icon svgIcon="plus"/>{{ primaryActionLabel }}</button>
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
    .toolbar-search { width: 260px; max-width: 100%; }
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
