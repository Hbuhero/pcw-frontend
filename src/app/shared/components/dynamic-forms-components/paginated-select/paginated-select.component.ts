import {LoggingService} from '../../../../services/logging.service';
import {Component, EventEmitter, forwardRef, Input, OnChanges, OnDestroy, OnInit, Output} from '@angular/core';
import {ControlValueAccessor, NG_VALUE_ACCESSOR, UntypedFormControl, UntypedFormGroup} from '@angular/forms';
import {Observable, of, Subject} from 'rxjs';
import {catchError, debounceTime, distinctUntilChanged, map, switchMap, takeUntil, tap} from 'rxjs/operators';
import {FieldConfig} from '../field.interface';
import {isFieldRequired} from '../pipes/field-error.pipe';
import {MatDialog} from '@angular/material/dialog';
import {PaginatedSelectTableComponent} from './paginated-select-table/paginated-select-table.component';
import {NotificationService} from '../../../../services/notification.service';
import {FieldRequestInput} from '../../paginated-table/paginated-data-table/field-request-input.model';
import {GraphqlService} from '../../../../services/graphql.service';
import {SettingsService} from '../../../../services/settings.service';
import {fadeIn} from '../../../animations/router-animation';

/** One page request: the search term ('' for the normal list) and the 1-based page. */
interface PageLoad {
  term: string;
  page: number;
}

/** The PCW page envelope (`Page.build_response`): `{status, code, message, content, page}`. */
interface PageEnvelope {
  status?: boolean;
  content?: any[];
  page?: {number?: number; numberOfPages?: number};
}

/**
 * A select that pages its options from the server, for registers too large to load whole.
 *
 * - Opening shows the query's first page (`pageSize`, sorted by `sortField`); scrolling loads the next.
 * - Typing re-runs the same query with `filtering[searchFilterKey]` (default `search`); the results
 *   replace the list, they are not mixed into it. Clearing the search loads the normal list again.
 * - Selected options are pinned at the top whatever the list shows, so a choice made from one search is
 *   never dropped by the next. Seed them with `initialOptions` when editing (e.g. an operator's equipment).
 */
@Component({
  selector: 'app-paginated-select',
  templateUrl: './paginated-select.component.html',
  styleUrls: ['./paginated-select.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => PaginatedSelectComponent),
      multi: true
    }
  ],
  animations: [fadeIn],
  standalone: false
})
export class PaginatedSelectComponent implements OnInit, OnDestroy, OnChanges, ControlValueAccessor {

  @Input() field: FieldConfig;
  @Input() group: UntypedFormGroup = new UntypedFormGroup({});
  @Input() disabled = false;
  @Output() fieldValue = new EventEmitter();
  /** Read each time: the marker must not depend on whether the control was empty when the field started. */
  get required(): boolean { return isFieldRequired(this.field, this.group); }
  noEntriesFoundLabel = 'No entry matches';
  /** Selected options first, then the current list without them. */
  options: any[] = [];
  /* indicate a page request is in progress */
  searching = false;
  /* control for the search input value */
  searchCtrl: UntypedFormControl = new UntypedFormControl('');
  /** True while more pages of the current list remain; drives infinite scroll. */
  hasMore = false;
  selected: any;
  showTable = false;

  /** The current list: the normal list or the search results, page by page. */
  private results: any[] = [];
  /** Options for the selected values, by value: what keeps them listed when the results change. */
  private readonly selectedOptions = new Map<string, any>();
  private term = '';
  private page = 1;
  private readonly load$ = new Subject<PageLoad>();
  private readonly destroy$ = new Subject<void>();

  constructor(
    public dialog: MatDialog,
    private graphService: GraphqlService,
    private settings: SettingsService,
    private notificationService: NotificationService,
  ) {
  }

  onChange: any = () => {
  }
  onTouched: any = () => {
  }

  ngOnInit() {
    try {
      this.setDefault();
      this.checkRequiredFields(this.field, 'field');
      if (this.field?.key) {
        if (!this.group.contains(this.field.key)) this.group.addControl(this.field.key, new UntypedFormControl('', []));
      }
      (this.field?.initialOptions || []).map(item => this.toOption(item))
        .forEach(option => this.selectedOptions.set(option.optionValue, option));
      this.rebuild(); // show the current selection before the first page arrives

      // switchMap: a newer search (or the cleared one) cancels a response still on its way.
      this.load$.pipe(
        tap(() => this.searching = true),
        switchMap(load => this.fetch(load).pipe(map(envelope => ({load, envelope})))),
        takeUntil(this.destroy$),
      ).subscribe(({load, envelope}) => {
        this.searching = false;
        this.applyPage(load, envelope);
      });

      this.searchCtrl.valueChanges.pipe(
        map(value => String(value ?? '').trim()),
        debounceTime(300),
        distinctUntilChanged(),
        takeUntil(this.destroy$),
      ).subscribe(term => this.load$.next({term, page: 1}));

      this.load$.next({term: '', page: 1});
    } catch (error) {
      LoggingService.error(error);
    }
  }

  ngOnChanges(): void {
    this.setDefault();
    if (this.field.key) {
      this.checkRequiredFields(this.field, 'field');
      if (this.disabled) {
        this.group.controls[this.field.key]?.disable();
      } else {
        this.group.controls[this.field.key]?.enable();
      }
    }
  }

  /** Load the next page of the current list (normal or search). */
  getNextPage(): void {
    if (!this.searching && this.hasMore) {
      this.load$.next({term: this.term, page: this.page + 1});
    }
  }

  /** Remember the options behind the selection, then emit the change. */
  fieldChange(event: any) {
    this.settingValue(event.value);
    const values = this.selectedValues();
    const known = new Map([...this.selectedOptions, ...this.options.map(option => [option.optionValue, option] as [string, any])]);
    this.selectedOptions.clear();
    values.forEach(value => known.has(value) && this.selectedOptions.set(value, known.get(value)));
    const objects = values.map(value => this.selectedOptions.get(value)).filter(Boolean);
    this.fieldValue.emit({value: event.value, field: this.field, object: this.field.multiple ? objects : objects[0] ?? null});
  }

  openedChange(opened: boolean) {
    // Pin what was just picked once the panel closes; doing it per click would make options jump.
    if (!opened) {
      this.rebuild();
    }
  }

  queryFields(): FieldRequestInput[] {
    const fields: any[] = [];
    (this.field?.searchFields)?.forEach(field => {
      let value: any = {
        fieldName: field,
        isSearchable: true,
        isSortable: false,
        operation: 'LK',
        searchValue: this.searchCtrl?.value || ''
      };
      if (this.field?.sortField === field) {
        value = {
          ...value,
          isSortable: true,
          orderDirection: 'ASC'
        };
      } else {
        if (value.hasOwnProperty('isSortable')) {
          delete value.isSortable;
        }
        if (value.hasOwnProperty('orderDirection')) {
          delete value.orderDirection;
        }
      }
      fields.push(value);
    });
    return fields;
  }

  setDefault() {
    /** Defining Default Values */
    this.field = {
      ...this.field,
      label: this.field?.label || '',
      hideRequiredMarker: this.field?.hideRequiredMarker || true,
      key: this.field?.key || 'id',
      placeholder: this.field?.placeholder || this.field?.label || '',
      multiple: this.field?.multiple || false,
      dynamicPipes: this.field?.dynamicPipes || [{pipe: 'defaultCase'}, {
        pipe: 'replace',
        firstArgs: '_',
        secondArgs: ' '
      }],
      hint: this.field?.hint || '',
      validations: this.field?.validations || [],
      pageSize: this.field?.pageSize || 10,
      value: this.settings.isNullOrUndefined(this.field?.value) ? null : this.field?.value,
      mustHaveFilters: this.field.mustHaveFilters || [],
      optionValue: this.field.optionValue || 'id',
      optionName: this.field.optionName || '',
      fetchPolicy: this.field.fetchPolicy || 'network-only',
      searchFields: this.field.searchFields || [],
      searchFilterKey: this.field.searchFilterKey || 'search',
    };
  }

  settingValue($event: any): void {
    this.selected = $event;
    this.onChange(this.selected);
  }

  writeValue(value: any): void {
    this.selected = value;
    this.rebuild();
  }

  registerOnChange(onChange: any): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: any): void {
    this.onTouched = onTouched;
  }

  setDisabledState?(isDisabled: boolean): void {
    this.disabled = isDisabled;
    const key = this.field.key as string;
    if (isDisabled) {
      this.group.controls[key].disable();
    } else {
      this.group.controls[key].enable();
    }
  }

  checkRequiredFields(input, attr) {
    if (input === null) {
      LoggingService.error('Attribute \'' + attr + '\' is required');
    }
  }

  ngOnDestroy() {
    this.destroy$.next();
  }

  showTableFn() {
    if (!this.disabled) {
      this.showTable = true;
      const dialogRef = this.dialog.open(PaginatedSelectTableComponent, {
        width: '80%',
        data: {
          title: this.field.label,
          query: this.field.query,
          fields: this.queryFields(),
          multiple: this.field.multiple,
          isPaginated: true,
          tableColumns: this.field.tableColumns,
          mapFunction: this.field.mapFunction,
          noSearchFields: this.field.noSearchFields,
          mustHaveFilters: this.field.mustHaveFilters,
          optionValue: this.field.optionValue,
          initialSelection: this.field.multiple ? this.selected : [this.selected]
        }
      });

      dialogRef.afterClosed().pipe(takeUntil(this.destroy$)).subscribe((result: any) => {
        this.showTable = false;
        if (result) {
          const picked = (this.field.multiple ? result : [result]).map((item: any) => this.toOption(item));
          picked.forEach((option: any) => this.selectedOptions.set(option.optionValue, option));
          this.selected = this.field.multiple ? picked.map((option: any) => option.optionValue) : picked[0]?.optionValue;
          this.group.controls[this.field.key as string].patchValue(this.selected);
          this.fieldChange({value: this.selected});
          this.rebuild();
        }
      });
    }
  }

  /** One page of the field's query: `searchDto` for paging and order, `filtering` for the search. */
  private fetch({term, page}: PageLoad): Observable<PageEnvelope | null> {
    const filtering = {
      ...(this.field.additionalVariables || {}),
      ...(term ? {[this.field.searchFilterKey as string]: term} : {}),
    };
    const pageableParam = {
      pageNumber: page,
      itemsPerPage: this.field.pageSize,
      sortBy: this.field.sortField || 'id',
      sortDirection: this.field.sortField ? 'ASC' : 'DESC',
    };
    return this.graphService.queryObservable(
      {query: this.field.query, variables: {searchDto: {pageableParam}, filtering}},
      this.field.fetchPolicy,
    ).pipe(
      map(({data, errors}: any) => {
        if (errors) {
          LoggingService.error(errors);
          this.notificationService.errorMessage(errors[0]?.message);
        }
        return data ? Object.values(data)[0] as PageEnvelope : null;
      }),
      catchError(error => {
        LoggingService.error(error);
        this.notificationService.errorMessage(error?.message || error?.[0]?.message);
        return of(null);
      }),
    );
  }

  /** Page 1 replaces the list (a new search, or the normal list again); later pages extend it. */
  private applyPage(load: PageLoad, envelope: PageEnvelope | null) {
    if (!envelope?.status) {
      return;
    }
    const rows = (envelope.content || []).filter(Boolean).map(item => this.toOption(item));
    if (load.page === 1) {
      this.results = rows;
    } else {
      const seen = new Set(this.results.map(option => option.optionValue));
      this.results = this.results.concat(rows.filter(option => !seen.has(option.optionValue)));
    }
    this.term = load.term;
    this.page = load.page;
    this.hasMore = (envelope.page?.number ?? load.page) < (envelope.page?.numberOfPages ?? 0);
    // A selected option met again in the results takes its fresh label.
    rows.filter(option => this.selectedOptions.has(option.optionValue))
      .forEach(option => this.selectedOptions.set(option.optionValue, option));
    this.rebuild();
  }

  /** Selected options pinned on top, then the current list without them. */
  private rebuild() {
    const values = this.selectedValues();
    const chosen = new Set(values);
    // A value with no known option still needs a mat-option, or mat-select drops it on the next change.
    const pinned = values.map(value => this.selectedOptions.get(value) ?? {optionValue: value, name: value});
    this.options = [...pinned, ...this.results.filter(option => !chosen.has(option.optionValue))];
  }

  private selectedValues(): string[] {
    const value = this.field?.key ? this.group?.get(this.field.key)?.value : this.selected;
    const values = Array.isArray(value) ? value : value === null || value === undefined || value === '' ? [] : [value];
    return values.map(item => item + '');
  }

  private toObject(arr: string[], item: any) {
    return arr.reduce((value, key) => value?.[key], item);
  }

  /** A server row as a mat-option: `mapFunction` first, then `optionName` (comma-joined paths) and `optionValue`. */
  private toOption(row: any) {
    const item = this.field.mapFunction ? this.field.mapFunction(row) : row;
    const name = this.field?.optionName
      ?.split(',')
      ?.map(path => path.includes('.') ? this.toObject(path.split('.'), item) : item?.[path])
      ?.join(' - ');
    return {
      ...item,
      name: name || item?.name,
      optionValue: (item?.value ?? item?.[this.field?.optionValue || '']) + '',
    };
  }
}
