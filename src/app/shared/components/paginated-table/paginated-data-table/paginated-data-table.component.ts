import {DocumentNode} from '@apollo/client/core';
import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  TemplateRef,
  ViewChild,
} from '@angular/core';
import {ROUTE_ANIMATIONS_ELEMENTS} from '../../../animations/router-animation';
import {UntypedFormControl} from '@angular/forms';
import {DataTableActionButton} from './action-button.model';
import {MatPaginator} from '@angular/material/paginator';
import {MatSort} from '@angular/material/sort';
import {PageEvent} from '@angular/material/paginator';
import {MatTableDataSource} from '@angular/material/table';
import {merge, Observable, of, Subject, Subscription} from 'rxjs';
import {catchError, first, map, mapTo, startWith, switchMap,} from 'rxjs/operators';
import {PageFilteringInput} from './data-page.model';
import {SelectionModel} from '@angular/cdk/collections';
import {TableConfiguration, UserTypesControl,} from './paginated-table-configuration.model';
import {NotificationService} from '../../../../services/notification.service';
import {GraphqlService} from '../../../../services/graphql.service';
import {SettingsService} from '../../../../services/settings.service';
import {AccountTypeEnum, BaseResponse,} from '../../../../common/interfaces/global-interfaces';
import {Action, Store} from '@ngrx/store';
import {Actions, ofType} from '@ngrx/effects';
import {StorageService} from '../../../../services/storage.service';
import _ from 'lodash';
import {StoreItemEntity} from '../../../../store/entities/store-item/store-item.model';
import {TableConf} from '../paginated-data-table-configs/paginated-data-table-configs.component';
import {DataService} from '../../../../services/data.service';
import {ActionButton} from '../../../../common/interfaces/data.interfaces';
import {FieldConfig} from '../../dynamic-forms-components/field.interface';
import {ExportService} from '../../../../services/export.service';
import {AppState} from "../../../../store";
import {StoreItemActions} from "../../../../store/entities/store-item/store-item.actions";

@Component({
  selector: 'app-paginated-data-table',
  templateUrl: './paginated-data-table.component.html',
  styleUrls: ['./paginated-data-table.component.scss'],
  standalone: false,
})
export class PaginatedDataTableComponent
  implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  viewModes: { label: string; value: 'card' | 'table' }[] = [
    {label: 'Table View', value: 'table'},
    {label: 'Grid View', value: 'card'},
  ];
  density: 'default' | 'table-comfortable' | 'table-compact' = 'default';
  selectedViewMode: 'card' | 'table' = 'table';
  @Input() templates: any[];
  @Input() customView!: TemplateRef<any>;
  @Input() filterFields: FieldConfig[] = [];
  @Input() useTemplateView: boolean;
  routeAnimationsElements = ROUTE_ANIMATIONS_ELEMENTS;
  /** Table Inputs */
  @Input() tableList = [];
  @Input() query: any;
  /** Render cards automatically at phone widths while keeping the selected desktop view. */
  @Input() mobileCards = true;
  /** Supplied rows are already one server page; the parent owns searching and paging. */
  @Input() externalPaging = false;
  @Input() externalTotal = 0;
  @Input() externalPage = 1;
  @Output() pageRequested = new EventEmitter<number>();
  @Output() searchRequested = new EventEmitter<string>();
  @Input() errorMessage: string | null = null;
  @Input() emptyKind: 'initial' | 'filtered' | 'permission' = 'initial';
  @Output() retry = new EventEmitter<void>();
  /** Trigger Server Request */
  @Input() resetTable = false;
  exportDataOnly = true;
  @Input() exportGraph?: {
    baseUrl?: string;
    query?: DocumentNode;
    variables: any;
    queryKey: any;
    fileName?: string;
  };
  @Input() permissions: any = {};
  @Input() userTypes: UserTypesControl = {};
  @Input() noSearchFields: string[] = [];
  @Input() customSearchFields: string[] = [];
  @Input() initialDataSelected: any[] = [];
  @Input() initialSortField?: { key: string; sortOrder: 'ASC' | 'DESC' };
  @Input() additionalVariables?: { [id: string]: any };
  @Input() tableConfigurations: TableConfiguration = {
    tableColumns: [],
    tableCaption: '',
    allowPagination: true,
    tableNotifications: null,
    useRowClick: true,
    actionIcons: {
      edit: false,
      delete: false,
      more: false,
      customPrimary: false,
    },
    doneLoading: false,
    deleting: {},
    active: {},
    error: {},
    loading: {},
    showSearch: true,
    showBorder: true,
    showNumbers: false,
    useMultiViews: true,
    empty_msg: 'No Data',
    customPrimaryMessage: '',
    useFullObject: false,
  };
  @Input() loading: boolean = false;
  @Input() showExportButton: boolean = false;
  @Input() exportAllFileName = '';
  /**
   * Filter keys the backend query cannot accept. They are kept out of the
   * GraphQL variables and matched against the loaded rows instead.
   * Use 'formKey' when the row field has the same name, or 'formKey:row.path'
   * when it does not, e.g. 'country:location.name'.
   */
  @Input() clientFilterKeys: string[] = [];
  /**
   * Row fields the search box matches in memory, e.g. ['name', 'location.name'].
   * Set this when the backend searchTerm does not cover every field users expect.
   */
  @Input() clientSearchFields: string[] = [];
  @Input() searchPlaceholder: string = 'Search...';
  /** Header text for the row actions column. Blank leaves the header empty. */
  @Input() actionColumnLabel: string = '';
  @Input() uppercaseHeaders: boolean = false;
  tableLoading: boolean = false;
  searchFieldControl: UntypedFormControl;
  /** Table Events */
  @Output() rowCheckBox: EventEmitter<any> = new EventEmitter();
  @Output() rowCustomPrimary: EventEmitter<any> = new EventEmitter();
  @Output() rowUpdate: EventEmitter<any> = new EventEmitter();
  @Output() rowDownload: EventEmitter<any> = new EventEmitter();
  @Output() rowDelete: EventEmitter<any> = new EventEmitter();
  @Output() rowPreview: EventEmitter<any> = new EventEmitter();
  @Output() rowPrint: EventEmitter<any> = new EventEmitter();
  @Output() totalRecords: EventEmitter<any> = new EventEmitter();
  @Output() customAction: EventEmitter<any> = new EventEmitter();
  @Input() loadingMessage?: string;
  // list of all the added buttons that you want to deal with separately
  @Input() actionButtons: DataTableActionButton[] = [];
  @Input() newActionButtons: ActionButton[] = [];
  @Input() customActions: DataTableActionButton[] = [];
  @Output() getData = new EventEmitter();
  @Output() onFilterOutput = new EventEmitter();
  @Input() upsertAction: Action = undefined;
  @Input() deleteAction: Action = undefined;
  @Input() storeEntity: StoreItemEntity;
  actions$ = inject(Actions);
  subscriptions: Subscription = new Subscription();
  /** list of fields that are searchable */
  showDelete: any = {};
  searchFields: string;
  searchQuery: string = '';
  showDownload: any = {};
  doSearch = false;
  dataSource: MatTableDataSource<any> = new MatTableDataSource<any>([]);
  @Output() selectionChange = new EventEmitter<any>();
  selection = new SelectionModel<any>(true, []);
  displayedColumns: string[] = [];
  reCreatedVisibleColumns: string[] = [];
  selectedColumn: string[];

  showButtonConfirm: any = {};
  @ViewChild(MatPaginator, {static: true}) paginator?: MatPaginator;
  @ViewChild(MatSort) sort?: MatSort;
  @ViewChild('input') input?: ElementRef;
  @Input() pageSize = 10;
  @Input() pageSizeOptions = [10, 20, 50, 100];
  resultLength?: number;
  loadingExportData: boolean = false;
  @Input() queryKey = 'items';
  @Input() fetchPolicy: 'cache-first' | 'network-only' = 'network-only';
  tempData?: BaseResponse<any[]>;
  @Input() showDateRange: boolean = false;
  userType: AccountTypeEnum;
  dataService = inject(DataService);
  // OPTIONAL TOOL BAR COMPONENTS TO BE INCLUDED
  @Input() showTableSearch: boolean = true;
  @Input() showTableFilters: boolean = true;
  @Input() showTableSelect: boolean = true;
  @Input() tableTitle: string = '';
  @Input() subTitle: string = '';
  @Input() primaryActionLabel: string = '';
  @Input() hidePrimaryAction: boolean = false;
  @Output() onPrimaryAction = new EventEmitter<void>();
  @Output() searchTermChange = new EventEmitter<string>();
  //NEW FILTER
  @Output() applyFiltersEvent = new EventEmitter<void>();
  @Output() resetFiltersEvent = new EventEmitter<void>();
  selectionMode = false;
  private resetDataTable$: Subject<boolean> = new Subject<boolean>();
  private tempFilters: any = {};
  private tempSearchQuery: string = '';
  /** Filters handled in memory because the backend query cannot accept them. */
  private clientFilters: any = {};
  // paginated-data-table.component.ts
  /** Variables supplied by the parent, restored on reset. */
  private baseVariables: any = {};

  constructor(
    private readonly graphService: GraphqlService,
    private readonly settings: SettingsService,
    private readonly notificationService: NotificationService,
    private readonly storageService: StorageService,
    private readonly store: Store<AppState>,
    private readonly exportService: ExportService
  ) {
    this.userType = this.storageService.get('userType');
    this.searchFieldControl = new UntypedFormControl('');
    this.tableConfigurations.showSearch =
      this.tableConfigurations.showSearch !== null
        ? this.tableConfigurations.showSearch
        : true;
    this.tableConfigurations.allowPagination =
      this.tableConfigurations.allowPagination !== null
        ? this.tableConfigurations.allowPagination
        : true;
    this.tableConfigurations.showBorder =
      this.tableConfigurations.showBorder !== null
        ? this.tableConfigurations.showBorder
        : false;
    this.searchFields = this.tableConfigurations.tableColumns
      .map((column) => column.name)
      .join(',');
    this.tableConfigurations.actionIcons = this.tableConfigurations.actionIcons
      ? this.tableConfigurations.actionIcons
      : {
        edit: false,
        delete: false,
        download: false,
        more: false,
        print: false,
        cancel: false,
        customPrimary: false,
      };
    this.tableConfigurations.active = this.tableConfigurations.active
      ? this.tableConfigurations.active
      : {};
  }

  /** True when this table filters and searches the loaded rows itself. */
  get filtersInMemory(): boolean {
    return !!this.clientFilterKeys?.length || !!this.clientSearchFields?.length;
  }

  toggleTableColumnsVisibility(data: string[]) {
    const copyDisplayedColumns = [...this.displayedColumns];
    this.reCreatedVisibleColumns = copyDisplayedColumns
      ?.filter((z) => data?.includes(z))
      ?.filter((z) => z != 'action' && z != 'position');
    if (copyDisplayedColumns?.find((x) => x == 'position')) {
      this.reCreatedVisibleColumns.unshift('position');
    }
    if (copyDisplayedColumns?.find((x) => x == 'action')) {
      this.reCreatedVisibleColumns.push('action');
    }
  }

  // onFilterChange(event: any) {

  //   this.onFilterOutput.emit(event);
  // }

  //NEW FLITER LOGIC

  @Input() mapFunction: (item: any) => {} = (item: any) => {
    return {
      ...item,
    };
  };

  // newSearch(query: string) {
  //   this.tempSearchQuery = query;
  //   this.searchTermChange.emit(query);
  // }

  onFilterChange(event: any) {
    this.tempFilters = event;
    this.onFilterOutput.emit(event);
  }

  applyFilters() {
    this.searchQuery = this.tempSearchQuery;

    const clientKeys = this.clientFilterPaths();
    const serverFilters: any = {};
    const localFilters: any = {};
    Object.entries(this.tempFilters || {}).forEach(([key, value]) => {
      if (clientKeys[key]) {
        localFilters[key] = value;
      } else {
        serverFilters[key] = value;
      }
    });

    this.clientFilters = localFilters;
    this.additionalVariables = {
      ...this.additionalVariables,
      ...serverFilters,
    };
    this.search();
    this.applyFiltersEvent.emit();
  }

  resetFilters() {
    this.tempFilters = {};
    this.clientFilters = {};
    this.tempSearchQuery = '';
    this.searchQuery = '';
    // Restore the parent's variables so base scoping (e.g. a category) survives.
    this.additionalVariables = {...this.baseVariables};
    this.searchFieldControl.setValue('');
    this.paginator.pageIndex = 0;
    this.search();
    this.resetFiltersEvent.emit();
  }

  onPrimaryActionClick() {
    this.onPrimaryAction.emit();
  }

  //HANDLING NEW SELECT FUNCTIONALITY
  handleBulkSelect(active?: any) {
    if (typeof active === 'boolean') {
      this.selectionMode = active;
    } else {
      this.selectionMode = !this.selectionMode;
    }

    // LOGIC TO ADD/REMOVE THE SELECT COLUMN
    if (this.selectionMode) {
      if (!this.reCreatedVisibleColumns.includes('select')) {
        this.reCreatedVisibleColumns = [
          'select',
          ...this.reCreatedVisibleColumns,
        ];
      }
    } else {
      this.reCreatedVisibleColumns = this.reCreatedVisibleColumns.filter(
        (col) => col !== 'select'
      );
      this.selection.clear();
    }
  }

  handleSelectToggle(active: boolean) {
    this.selectionMode = active;
    if (!active) {
      this.selection.clear();
    }
  }

  deleteSelectedItems() {
    const selectedData = this.selection.selected;

    if (selectedData.length === 0) {
      this.notificationService.errorMessage('Please select items to delete');
      return;
    }

    const valuesToDelete = this.tableConfigurations.useFullObject
      ? selectedData
      : selectedData.map((item) => item.id);

    this.rowDelete.emit(valuesToDelete);

    this.selection.clear();
  }

  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.tableList.length;
    return numSelected === numRows;
  }

  onTableConfChange(mode: TableConf) {
    this.selectedViewMode = mode?.viewMode;
    this.density = mode?.density;
    this.toggleTableColumnsVisibility(mode?.selectedColumn);
  }

  isVisibleData(key) {
    return this.reCreatedVisibleColumns?.indexOf(key) > -1;
  }

  handleSelection(tableData: any) {
    this.selection.toggle(tableData);
    this.selectionChange.emit(this.selection.selected);
  }

  handleSelectAll() {
    const numSelected = this.selection?.selected?.length;
    const numRows = this.tableList?.length; // or tableData.length if passed
    if (numSelected === numRows) {
      this.selection.clear();
    } else {
      this.tableList.forEach((row) => this.selection.select(row));
    }
    this.selectionChange.emit(this.selection.selected);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['tableList'] && this.tableList) {
      this.tableList = changes['tableList']?.currentValue;
      this.dataSource = new MatTableDataSource(this.tableList);
      this.dataSource.sort = this.sort;

      this.resultLength = this.externalPaging ? this.externalTotal : this.tableList?.length;
      this.dataSource.paginator = this.externalPaging ? null : this.paginator;
      if (this.paginator && !this.externalPaging) this.paginator.pageIndex = 0;
    }

    if (this.resetTable) {
      this.resetDataTable$.next(true);
      this.showDelete = {};
    } else {
      this.resetDataTable$.next(false);
    }
  }

  ngOnInit(): void {
    this.baseVariables = {...(this.additionalVariables || {})};
    this.dataSource.paginator = this.paginator ?? null;
    this.dataSource.sort = this.sort ?? null;

    this.prepareTableColumns();

    this.dataSource = new MatTableDataSource(this.tableList);

    if (this.upsertAction) {
      this.subscriptions.add(
        this.actions$.pipe(ofType(<any>this.upsertAction)).subscribe((data) => {
          if (this.storeEntity == data?.entity) {
            this.upsertData(data?.storeItem);
          }
        })
      );
    }

    if (this.deleteAction) {
      this.subscriptions.add(
        this.actions$.pipe(ofType(<any>this.deleteAction)).subscribe((data) => {
          this.removeData(data);
        })
      );
    }
  }

  upsertData(data) {
    if (Array.isArray(data)) {
      data.forEach((x) => {
        let items = this.dataSource?.data
          ?.filter((item) => item.id != x.id)
          .concat([x])
          ?.map((z) => {
            return {
              ...z,
              id: Number(z?.id),
            };
          });
        const sorted = this.dataService?.sortArray(items, 'id', 'DESC');
        items = this.mapper(sorted);
        this.getData.emit(items);
        this.dataSource.data = items;
        this.tableList = this.dataSource.data;
      });
    } else {
      let items = this.dataSource?.data
        ?.filter((item) => item.id != data.id)
        .concat([data])
        ?.map((z) => {
          return {
            ...z,
            id: Number(z?.id),
          };
        });
      const sorted = this.dataService?.sortArray(items, 'id', 'DESC');
      items = this.mapper(sorted);
      this.dataSource.data = items;
      this.tableList = this.dataSource.data;
      this.getData.emit(items);
    }
  }

  mapper(items: any) {
    return this.mapFunction ? items?.map((y) => this.mapFunction(y)) : items;
  }

  export(format: 'excel' | 'pdf' | 'word', allData = false): void {
    const columns = this.tableConfigurations.tableColumns;

    if (!allData) {
      const data = this.tableList || [];
      const mapped = this.mapFunction
        ? data.map((i) => this.mapFunction(i))
        : data;
      const formatted = this.formatDateFields(mapped);

      this.exportService.exportTo(
        format,
        formatted,
        columns,
        this.exportFileName(),
        this.exportOptions()
      );
      return;
    }

    if (!this.query) {
      this.notificationService.errorMessage('Missing query for full export');
      return;
    }

    this.loadingExportData = true;
    const variables = {
      filtering: {
        ...(this.filtersInMemory ? {} : {searchTerm: this.searchQuery || null}),
        ...(this.additionalVariables || {}),
      },
    };

    this.graphService
      .queryObservable({query: _.cloneDeep(this.query), variables})
      .pipe(first())
      .subscribe({
        next: ({data, errors}) => {
          this.loadingExportData = false;

          if (errors?.length) {
            this.notificationService.errorMessage(errors[0].message);
            return;
          }

          const firstKey = data ? Object.keys(data)[0] : null;
          const response = firstKey ? data[firstKey] : [];

          const rawData = Array.isArray(response)
            ? response
            : response?.data || response?.items || response?.results || [];

          const visibleData = this.applyInMemoryFilters(rawData);
          const exportData = this.mapFunction
            ? visibleData.map((i) => this.mapFunction(i))
            : visibleData;

          const formatted = this.formatDateFields(exportData);

          this.exportService.exportTo(
            format,
            formatted,
            columns,
            this.exportAllFileName || this.exportFileName(),
            this.exportOptions()
          );
        },
        error: (err) => {
          this.loadingExportData = false;
          this.notificationService.errorMessage(err.message || 'Export failed');
        },
      });
  }

  removeData(event) {
    this.dataSource.data = this.dataSource?.data?.filter(
      (item) => item?.id.toString() != event?.id
    );
    this.tableList = this.dataSource.data;
    this.getData.emit(this.dataSource?.data);
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }

  newSearch(query) {
    this.searchQuery = query;
    if (this.externalPaging) { this.searchRequested.emit(query); return; }
    this.search();
  }

  search() {
    if (!this.query) {
      this.dataSource.filter = this.searchQuery.trim().toLowerCase();
      this.resultLength = this.dataSource.filteredData.length;
      if (this.paginator) this.paginator.firstPage();
      return;
    }
    setTimeout(async () => {
      let index: number | undefined;
      if (this.paginator) index = 1;
      this.paginator.pageIndex = 1;
      const data = await this.getDataFromSource(
        index,
        this.paginator?.pageSize,
        this.searchQuery
      )
        .pipe(first())
        .toPromise();
      this.prepareDataAndColumns(data);
    }, 100);
  }

  ngAfterViewInit() {
    if (!this.query) {
      this.dataSource.sort = this.sort ?? null;
      this.dataSource.paginator = this.externalPaging ? null : this.paginator ?? null;
      return;
    }
    setTimeout(() => {
      merge(
        this.sort ? this.sort.sortChange : null,
        this.paginator?.page ?? null,
        this.resetDataTable$.pipe(mapTo(true))
      )
        .pipe(
          startWith({}),
          switchMap((i: any) => {
            let index: number | undefined;
            if (this.paginator) index = this.paginator.pageIndex + 1;
            return this.getDataFromSource(
              index,
              this.paginator?.pageSize,
              this.searchQuery
            );
          })
        )
        ?.subscribe((i: any) => {
          if (i) {
            this.prepareDataAndColumns(i);
          }
        });
    }, 10);
  }

  isClaudFlareVideoStream(data) {
    return data?.includes('stream');
  }

  getFlareId(data) {
    return data?.slice('stream:'.length);
  }

  prepareTableColumns() {
    let columns: string[];
    if (this.tableConfigurations?.showNumbers) {
      columns = [
        'position',
        ...this.tableConfigurations?.tableColumns.map((column) => column.name),
      ];
    } else {
      columns = [
        ...this.tableConfigurations?.tableColumns.map((column) => column.name),
      ];
    }
    if (
      this.tableConfigurations?.actionIcons?.edit ||
      this.tableConfigurations?.actionIcons?.print ||
      this.tableConfigurations?.actionIcons?.download ||
      this.tableConfigurations?.actionIcons?.more ||
      this.tableConfigurations?.actionIcons?.cancel ||
      this.tableConfigurations?.actionIcons?.customPrimary ||
      this.tableConfigurations?.actionIcons?.delete ||
      this.actionButtons.length > 0
    ) {
      this.displayedColumns = [...columns, 'action'];
    } else {
      this.displayedColumns = columns;
    }

    this.selectedColumn = this.displayedColumns;

    this.toggleTableColumnsVisibility(this.selectedColumn);

    if (this.tableConfigurations.allowPagination && this.dataSource.paginator) {
      this.dataSource.paginator = this.paginator ?? null;
    }

    this.dataSource.sort = this.sort ?? null;
  }

  prepareDataAndColumns(response: BaseResponse<any[]>) {
    this.tableLoading = false;
    if (!this.doSearch) {
      this.tempData = response;
    } else {
      this.doSearch = false;
    }
    const dataValues = response && response?.data ? response?.data : [];
    // Match on the raw rows: mapped values may carry rendered markup.
    const visibleValues = this.applyInMemoryFilters(dataValues);
    const mappedValues = this.mapFunction
      ? visibleValues.map((i) => this.mapFunction(i))
      : visibleValues;
    this.dataSource = new MatTableDataSource(mappedValues);
    if (this.filtersInMemory) {
      this.dataSource.paginator = this.paginator ?? null;
      this.dataSource.sort = this.sort ?? null;
    }
    this.tableList = this.dataSource?.data;
    if (this.selection.hasValue()) {
      const tableSelection = this.settings
        .removeDuplicates(this.selection.selected, 'id')
        .map((item) => item['id']);
      this.initialDataSelected = (this.initialDataSelected || []).concat(
        tableSelection.filter(
          (item) => (this.initialDataSelected || []).indexOf(item['id']) === -1
        )
      );
    }
    this.dataSource.data.forEach((row) => {
      if (
        this.initialDataSelected?.some((item) => item + '' === row['id'] + '')
      ) {
        this.selection.select(row);
      }
    });

    const totalCount = this.filtersInMemory
      ? mappedValues.length
      : response?.page?.totalElements;
    this.totalRecords.emit(totalCount);
    this.getData.emit(mappedValues);
    this.resultLength = totalCount;
    this.loading = false;
    this.prepareTableColumns();
  }

  // Method to get data
  getDataFromSource(
    pageNumber?: number,
    itemsPerPage?: number,
    searchKeyword = null
  ): Observable<BaseResponse<any[]>> {
    const hasKeyWord = !!searchKeyword;
    if (!this.query) return;

    try {
      this.tableLoading = true;

      // In-memory mode pulls the whole result set once, then pages and
      // searches it locally, so paging and searchTerm stay off the request.
      let filtering: PageFilteringInput = this.filtersInMemory
        ? {...this.additionalVariables}
        : {
          pageNumber: pageNumber ?? 0,
          itemsPerPage: itemsPerPage ?? 0,
          searchTerm: hasKeyWord ? searchKeyword : null,
          ...this.additionalVariables,
        };
      let variables = {filtering};
      return this.graphService
        .queryObservable(
          {
            query: _.cloneDeep(this.query),
            variables: _.cloneDeep(variables),
          },
          this.fetchPolicy
        )
        .pipe(
          map(({data, errors}: any) => {
            if (errors) {
              this.notificationService.errorMessage(errors[0]?.message);
            }
            if ((Object.values(data)[0] as any)?.response?.status && this.storeEntity) {
              this.store.dispatch(StoreItemActions.loadStoreItems({
                entity: this.storeEntity,
                storeItems: (Object.values(data)[0] as any)?.data
              }))
            }
            return data ? Object.values(data)[0] : errors;
          }),
          catchError((error) => {
            this.tableLoading = false;
            this.notificationService.errorMessage(
              error.message || error[0].message
            );
            return of([]);
          })
        );
    } catch (error: any) {
      this.tableLoading = false;
      this.notificationService.errorMessage(error.message || error[0].message);
      return of();
    }
  }

  viewItemDetails(item: any) {
    if (this.tableConfigurations.useFullObject) {
      this.rowPreview.emit(item);
    } else {
      this.rowPreview.emit(item.id ?? item.uid);
    }
  }

  editItem(item: any) {
    if (this.tableConfigurations.useFullObject) {
      this.rowUpdate.emit(item);
    } else {
      this.rowUpdate.emit(item.id);
    }
  }

  printItem(itemId: any) {
    this.rowPrint.emit(itemId);
  }

  deleteItem(item: any) {
    if (this.tableConfigurations.useFullObject) {
      this.rowDelete.emit(item);
    } else {
      this.rowDelete.emit(item.id);
    }
  }

  customPrimaryItem(item: any) {
    if (this.tableConfigurations.useFullObject) {
      this.rowCustomPrimary.emit(item);
    } else {
      this.rowCustomPrimary.emit(item.id);
    }
  }

  downloadItem(item: any) {
    this.rowDownload.emit(item);
  }

  /** Two-digit row number (01, 02 …) as in the kit league table. */
  pad(n: number): string {
    return String(n).padStart(2, '0');
  }

  trackByFn(index: any, item: any) {
    return item ? (item.id ?? item.uid) : undefined;
  }

  cardRows(): any[] {
    const rows = this.dataSource?.filteredData || [];
    if (this.query || this.externalPaging || !this.paginator) return rows;
    const start = this.paginator.pageIndex * this.paginator.pageSize;
    return rows.slice(start, start + this.paginator.pageSize);
  }

  submitCustomButtom(button: DataTableActionButton, item: any, step: string) {
    const action = button.action;
    this.showButtonConfirm = {};
    if (step === 'first' && button.confirm_first) {
      this.showButtonConfirm[button.id + item.id] = true;
    } else {
      if (this.tableConfigurations.useFullObject) {
        this.customAction.emit({action, value: item});
      } else {
        this.customAction.emit({action, value: item.id});
      }
    }
  }

  resolveClass(stylingClass: string | ((item: any) => string) | undefined, item: any): string {
    if (typeof stylingClass === 'function') {
      return stylingClass(item);
    }
    return stylingClass || '';
  }

  onRowClick(tableListItem) {
    if (this.tableConfigurations?.useRowClick) {
      this.viewItemDetails(tableListItem);
    }
  }

  onRowKeydown(event: Event, item: any): void {
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    this.onRowClick(item);
  }

  onChangePage(event: PageEvent) {
    if (this.externalPaging) this.pageRequested.emit(event.pageIndex + 1);
  }

  /** Maps each client filter form key to the row path it matches against. */
  private clientFilterPaths(): { [formKey: string]: string } {
    const paths: { [formKey: string]: string } = {};
    (this.clientFilterKeys || []).forEach((entry) => {
      const [key, path] = entry.split(':');
      paths[key] = path || key;
    });
    return paths;
  }

  private readValue(item: any, path: string): any {
    return path.split('.').reduce((o, p) => (o ? o[p] : undefined), item);
  }

  private matchesClientFilters(item: any): boolean {
    const paths = this.clientFilterPaths();
    return Object.entries(this.clientFilters || {}).every(([key, value]) => {
      if (value === null || value === undefined || value === '') return true;
      const actual = this.readValue(item, paths[key] ?? key);
      return String(actual ?? '').toLowerCase() === String(value).toLowerCase();
    });
  }

  private matchesClientSearch(item: any): boolean {
    const term = (this.searchQuery || '').trim().toLowerCase();
    if (!term || !this.clientSearchFields?.length) return true;
    return this.clientSearchFields.some((field) =>
      String(this.readValue(item, field) ?? '')
        .toLowerCase()
        .includes(term)
    );
  }

  private applyInMemoryFilters(rows: any[]): any[] {
    if (!this.filtersInMemory) return rows;
    return (rows || []).filter(
      (item) => this.matchesClientFilters(item) && this.matchesClientSearch(item)
    );
  }

  private formatDateFields(data: any[]): any[] {
    return data.map((item) => {
      const formatted: any = {};
      for (const key of Object.keys(item)) {
        const value = item[key];
        if (value && typeof value === 'string' && !isNaN(Date.parse(value))) {
          const date = new Date(value);
          formatted[key] = date.toLocaleDateString('en-GB');
        } else {
          formatted[key] = value;
        }
      }
      return formatted;
    });
  }

  /** Heading printed inside the exported document. */
  private exportOptions() {
    return {
      title: this.tableTitle || this.exportAllFileName || 'Report',
      subtitle: this.subTitle || '',
    };
  }

  /** Slug built from the table title so downloads are self describing. */
  private exportFileName(): string {
    const base = this.tableTitle || this.exportAllFileName || 'export';
    const slug = base
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const stamp = new Date().toISOString().slice(0, 10);
    return `${slug || 'export'}-${stamp}`;
  }
}
