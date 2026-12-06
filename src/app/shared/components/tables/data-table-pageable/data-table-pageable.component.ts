import {tableLoadErrorMessage} from '../table-load-error';
import {SelectionModel} from "@angular/cdk/collections";
import {
  Component,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild
} from "@angular/core";
import {MatPaginator, PageEvent} from "@angular/material/paginator";
import {
  catchError,
  firstValueFrom,
  from,
  isObservable,
  lastValueFrom,
  map,
  Observable,
  of,
  Subscription,
  switchMap,
} from "rxjs";
import {TableColumn, TableColumnType, TableFilter} from "../../../interfaces/table.interface";
import {Option} from "../../dynamic-forms-components/field.interface";
import {GraphqlService} from "../../../../services/graphql.service";
import {DocumentNode} from "@apollo/client/core";
import {ExcelService} from "../../../../services/excel/excel.service";
import {Action, Store} from "@ngrx/store";
import {Actions, ofType} from "@ngrx/effects";
import {Sort} from "@angular/material/sort";
import {StoreItemEntity} from '../../../../store/entities/store-item/store-item.model';
import {StoreItemActions} from '../../../../store/entities/store-item/store-item.actions';
import {NotificationService} from "../../../../services/notification.service";
import {
  BtnActions,
  IconTypeEnum,
  initializedPageableParameter,
  PageResult,
  SearchDataDtoInput,
  SearchFieldsDtoInput
} from "../../../interfaces/global-interfaces";
import {fadeTable} from "../../../animations/animations.service";
import {AppState} from "../../../../store";
import _ from "lodash";

@Component({
  selector: 'app-data-table-pageable',
  standalone: false,
  templateUrl: './data-table-pageable.component.html',
  styleUrls: ['./data-table-pageable.component.scss'],
  animations: [fadeTable]
})
export class DataTablePageableComponent implements OnInit, OnDestroy, OnChanges {
  @Input() tableColumns: TableColumn[];
  @Input() pageSizeOptions: number[] = [10, 100, 250, 500];
  @Input() searchFields: SearchFieldsDtoInput[];
  @Input() searchDelayTime: number = 1000;
  @Input() showExport = false;
  @Input() publicLeaderSide = false;
  @Input({required: true}) query: DocumentNode;
  @Input() noDataIcon: boolean = true;
  @Input() additionalVariables: { [id: string]: any };
  /** Dropdown filters rendered inline with the search; selected values are merged into `filtering`. */
  @Input() filters: TableFilter[] = [];
  filterValues: Record<string, unknown> = {};
  filterOptions: Record<string, Observable<Option[]>> = {};
  @Output() selectionChange = new EventEmitter<any>();
  @Input() upsertAction: Action;
  @Input() deleteAction: Action;
  @Input() storeEntity: StoreItemEntity;
  @Input() loadAction: { action: Action, field: string };
  @Input() tableActions: BtnActions[] = [];
  @Output() btnClicked = new EventEmitter<{ id: string, data: any }>();
  /** Emits the clicked row. Rows only look clickable when something listens. */
  @Output() rowClicked = new EventEmitter<any>();
  @Input() hideSearch = false;
  /** Plain English, translated as `text | concat | translate` like every other label ("Search by plate or serial"). */
  @Input() searchPlaceholder = 'Search';
  /** Any name registered by IconService (icons.ts or an alias); an empty value drops the icon. */
  @Input() searchIcon: string | null = 'search';
  /**
   * Send the search box as `filtering[searchFilterKey]` instead of `searchDto.searchFields`: for registers
   * whose API owns a domain search (reference, customer, site…) that spans relations the generic search can't.
   */
  @Input() searchFilterKey?: string;
  /** Search fields always sent with the request (e.g. dropdown filters on a list whose API has no `filtering`). */
  @Input() baseSearchFields: SearchFieldsDtoInput[] = [];
  cacheSearchFields: SearchFieldsDtoInput[] = null;
  cacheTableData: any[];
  excelData: any[];
  tableColumnType = TableColumnType;
  subscriptions$: Subscription = new Subscription();
  selection = new SelectionModel<any>(true, []);
  @Input() searchDto: SearchDataDtoInput = {
    pageableParam: initializedPageableParameter
  };
  page: PageResult<any>;
  searchKey: string;
  loading: boolean;
  IconEnums = IconTypeEnum;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  timerRunning: boolean;
  private dataRequestSub?: Subscription;
  private readonly store = inject(Store<AppState>);
  private readonly graphqlService = inject(GraphqlService);
  private readonly notify = inject(NotificationService);
  private readonly excel = inject(ExcelService);
  private readonly actions$ = inject(Actions);

  @Input() mapFunction: (item: any) => {} = (item: any) => ({...item});

  ngOnDestroy() {
    this.dataRequestSub?.unsubscribe();
    this.subscriptions$.unsubscribe();
  }

  ngOnInit(): void {
    this.listenToActions();
  }

  handleSelection(tableData: any) {
    this.selection.toggle(tableData)
    this.selectionChange.emit(this.selection.selected);
  }

  handleSelectAll() {
    const numSelected = this.selection.selected.length;
    const numRows = this.cacheTableData.length; // or tableData.length if passed
    if (numSelected === numRows) {
      this.selection.clear();
    } else {
      this.cacheTableData.forEach(row => this.selection.select(row));
    }
    this.selectionChange.emit(this.selection.selected);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes?.['filters']) {
      this.filterOptions = Object.fromEntries((this.filters ?? []).map((filter) => [
        filter.key,
        isObservable(filter.options) ? filter.options : of(filter.options ?? []),
      ]));
      // A filter the screen took away (e.g. Status on a register's Active tab) must not keep filtering.
      const keys = new Set((this.filters ?? []).map((filter) => filter.key));
      this.filterValues = _.pickBy(this.filterValues, (_value, key) => keys.has(key));
    }

    const queryChange = changes?.['query'];
    const varsChange = changes?.['additionalVariables'] ?? changes?.['baseSearchFields'];
    if (!queryChange && !varsChange) {
      return;
    }

    // Ignore no-op additionalVariables identity churn (e.g. inline `{foo}` in templates).
    if (
      varsChange &&
      !queryChange &&
      !varsChange.firstChange &&
      _.isEqual(varsChange.previousValue, varsChange.currentValue)
    ) {
      return;
    }

    if (!this.query) {
      return;
    }

    this.searchDto = {
      ...this.searchDto,
      pageableParam: {...this.searchDto?.pageableParam, pageNumber: 1}
    };

    const isSubsequentChange =
      (queryChange && queryChange.firstChange === false) ||
      (varsChange && varsChange.firstChange === false);

    if (isSubsequentChange) {
      this.paginator?.firstPage();
    }

    this.loadData();
  }

  onRowClick(event: MouseEvent, data: any) {
    if (!this.rowClicked.observed) return;
    // Buttons, links and checkboxes in the row do their own thing.
    if ((event.target as HTMLElement)?.closest('button, a, input, mat-checkbox')) return;
    this.rowClicked.emit(data);
  }

  btnClick(id: string, data: any) {
    // console.log('clicked',id,data);
    this.btnClicked.emit({id, data});
  }

  loadData() {
    if (!this.query) {
      return;
    }

    this.searchDto = {
      ...this.searchDto,
      searchFields: this.baseSearchFields?.length || this.cacheSearchFields
        ? [...(this.baseSearchFields ?? []), ...(this.cacheSearchFields ?? [])]
        : undefined
    };

    this.dataRequestSub?.unsubscribe();
    this.dataRequestSub = this.getHttpData().subscribe();
  }

  onFilterChange() {
    this.searchDto = {
      ...this.searchDto,
      pageableParam: {...this.searchDto?.pageableParam, pageNumber: 1}
    };
    this.paginator?.firstPage();
    this.loadData();
  }

  onSearchClear() {
    this.searchKey = null;
    this.cacheSearchFields = null;
    this.loadData();
  }

  filterTable() {
    this.searchKey = this.searchKey?.toLowerCase();
    if (this.searchKey?.length > 0) {
      this.cacheSearchFields = this.searchFields?.map((searchField) => {
        if (searchField?.fieldValues?.length > 0) {
          return {
            fieldName: searchField?.fieldName,
            searchType: searchField?.searchType,
            fieldValues: searchField?.fieldValues,
          };
        } else {
          return {
            fieldName: searchField?.fieldName,
            searchType: searchField?.searchType,
            fieldValue: this.searchKey,
          };
        }
      });
    } else {
      this.cacheSearchFields = null;
    }
    this.loadData();
  }

  delayedFilter(event) {
    if (this.timerRunning) return;
    this.timerRunning = true;

    let timer = setTimeout(
      () => {
        this.searchDto = {
          ...this.searchDto,
          pageableParam: {...this.searchDto?.pageableParam, pageNumber: 1}
        }
        this.paginator.firstPage();
        this.filterTable();
        this.timerRunning = false;
      },
      this.searchDelayTime
    );
  }

  sortData(event: Sort) {
    this.searchDto = {
      ...this.searchDto,
      pageableParam: {
        ...this.searchDto?.pageableParam,
        sortBy: event?.direction != '' ? event.active : 'id',
        sortDirection: event.direction != '' ? event.direction.toUpperCase() : 'DESC',
      }
    }
    this.loadData();
  }

  isAllSelected() {
    const numSelected = this.selection.selected.length;
    return numSelected === this.cacheTableData.length;
  }

  handlePage(e?: PageEvent) {
    if (e) {
      this.searchDto = {
        ...this.searchDto,
        pageableParam: {
          ...this.searchDto?.pageableParam,
          pageNumber: e.pageIndex + 1,
          itemsPerPage: e.pageSize,
        }
      }

      this.loadData();
    }
  }

  getHttpData(forExport?: boolean) {
    if (!this.query) {
      this.loading = false;
      return of(null);
    }

    this.loading = true;
    const variables = {
      filtering: {
        ...this.additionalVariables,
        ..._.omitBy(this.filterValues, _.isNil),
        ...(this.searchFilterKey && this.searchKey?.trim() ? {[this.searchFilterKey]: this.searchKey.trim()} : {}),
      },
      searchDto: forExport
        ? {
            ...this.searchDto,
            pageableParam: {
              ...this.searchDto.pageableParam,
              pageNumber: 1,
              itemsPerPage: this.page?.page?.totalElements,
            },
          }
        : this.searchDto,
    };

    return this.graphqlService
      .queryObservable({
        query: _.cloneDeep(this.query),
        variables,
      })
      .pipe(
        switchMap(({data}: any) => from(this.aggregateRequestedPage(data, variables, forExport))),
        map((data: any) => {
          if (!data) {
            this.loading = false;
            return;
          }
          const result: PageResult<any> = Object.values(data)[0] as any;
          if (result) {
            if (forExport) {
              if (result?.content) {
                this.excelData = this.mapper([...result?.content]);
              }else{
                const dataArray = result?.data ? [result.data] : [];
                this.excelData = this.mapper([...dataArray]);
              }
            } else {
              if (result?.content) {
                this.page = {...result, content: []};
                this.cacheTableData = this.mapper(result?.content);
                this.loadDataToStore(result?.content);
              }else{
                const dataArray = result?.data ? [result.data] : [];
                this.page = {
                  ...result,
                  page: {
                    ...result?.page,
                    currentPageNumber: 0,
                    itemsPerPage: 10,
                    totalElements: dataArray?.length,
                    numberOfPages: Math.ceil(dataArray?.length / 10)
                  },
                  numberOfElements: dataArray?.length,
                  totalPages: Math.ceil(dataArray?.length / 10),
                  size: 10,
                  content: [],
                };

                this.cacheTableData = this.mapper(dataArray);
                this.loadDataToStore(dataArray);
              }
            }
          }
          if (result && !result['status'] && result['message']) {
            this.notify.errorSnackbar(result['message']);
          }
          this.loading = false;
        }),
        catchError((error) => {
          this.loading = false;
          this.notify.errorSnackbar(tableLoadErrorMessage(error));
          return of(null);
        })
      );
  }

  private async aggregateRequestedPage(data: any, variables: any, forExport?: boolean): Promise<any> {
    if (!data || forExport) return data;

    const resultKey = Object.keys(data)[0];
    const result = data[resultKey] as PageResult<any>;
    const requestedPageSize = variables.searchDto?.pageableParam?.itemsPerPage;
    const requestedPageNumber = variables.searchDto?.pageableParam?.pageNumber ?? 1;
    const content = result?.content;
    const totalElements = result?.page?.totalElements;

    if (
      !resultKey ||
      !Array.isArray(content) ||
      !requestedPageSize ||
      !totalElements ||
      content.length >= requestedPageSize
    ) {
      return data;
    }

    const startIndex = (requestedPageNumber - 1) * requestedPageSize;
    if (startIndex + content.length >= totalElements) return data;

    const backendPageSize = Math.min(
      result.page?.itemsPerPage ?? content.length,
      content.length,
    );
    if (!backendPageSize) {
      throw new Error('The API returned no rows for a page that should contain data');
    }

    const firstBackendPage = Math.floor(startIndex / backendPageSize) + 1;
    const endIndex = Math.min(startIndex + requestedPageSize, totalElements);
    const lastBackendPage = Math.ceil(endIndex / backendPageSize);
    const pageRequests = Array.from(
      {length: lastBackendPage - firstBackendPage + 1},
      (unused, index) => {
        const pageNumber = firstBackendPage + index;
        const pageVariables = _.cloneDeep(variables);
        pageVariables.searchDto.pageableParam = {
          ...pageVariables.searchDto.pageableParam,
          pageNumber,
          itemsPerPage: backendPageSize,
        };
        return this.graphqlService.query({
          query: _.cloneDeep(this.query),
          variables: pageVariables,
        });
      },
    );

    const responses = await Promise.all(pageRequests);
    const backendPages = responses.map((response: any) => response?.data?.[resultKey]);
    if (backendPages.some((page) => !Array.isArray(page?.content))) {
      throw new Error('Failed to load all rows for the selected page size');
    }

    const combinedContent = backendPages.flatMap((page) => page.content);
    const offsetInFirstPage = startIndex % backendPageSize;
    const requestedContent = combinedContent.slice(
      offsetInFirstPage,
      offsetInFirstPage + requestedPageSize,
    );
    const expectedContentLength = Math.min(requestedPageSize, totalElements - startIndex);
    if (requestedContent.length !== expectedContentLength) {
      throw new Error('The API returned fewer rows than requested for the selected page size');
    }

    const numberOfPages = Math.ceil(totalElements / requestedPageSize);

    return {
      ...data,
      [resultKey]: {
        ...result,
        content: requestedContent,
        page: {
          ...result.page,
          number: requestedPageNumber,
          currentPageNumber: requestedPageNumber,
          itemsPerPage: requestedPageSize,
          numberOfPages,
          hasPreviousPage: requestedPageNumber > 1,
          hasNextPage: requestedPageNumber < numberOfPages,
          previousPageNumber: requestedPageNumber > 1 ? requestedPageNumber - 1 : undefined,
          nextPageNumber: requestedPageNumber < numberOfPages ? requestedPageNumber + 1 : undefined,
        },
        numberOfElements: requestedContent.length,
        size: requestedPageSize,
        totalPages: numberOfPages,
        first: requestedPageNumber === 1,
        last: requestedPageNumber === numberOfPages,
        hasPrevious: requestedPageNumber > 1,
        hasNext: requestedPageNumber < numberOfPages,
      },
    };
  }

  exportExcelFunc() {
    this.excelData = [];
    this.notify
      .confirmation( { message: `Export all ${this.page?.page?.totalElements} rows of data?` , title: 'Export All' } )
      .then(async (value) => {
        if (value.isConfirmed) {
          await this.exportExcel();
        }
      });
  }

  /** An edited row is replaced where it is; a new row goes on top of the table. */
  upsertData(data) {
    (Array.isArray(data) ? data : [data]).filter(Boolean).forEach(x => this.upsertRow(x));
  }

  private upsertRow(data: any) {
    const row = this.mapFunction ? this.mapFunction(data) : data;
    const rows = [...(this.cacheTableData ?? [])];
    const index = rows.findIndex(item => isSameRow(item, data));

    if (index >= 0) {
      rows[index] = row;
      this.cacheTableData = rows;
      return;
    }

    rows.unshift(row);
    // Keep the page at its size: the row pushed off the end belongs to the next page now.
    const pageSize = this.searchDto?.pageableParam?.itemsPerPage;
    if (pageSize && rows.length > pageSize) {
      rows.length = pageSize;
    }
    this.cacheTableData = rows;
    if (this.page?.page) {
      this.page = {...this.page, page: {...this.page.page, totalElements: (this.page.page.totalElements ?? 0) + 1}};
    }
  }

  removeData(event) {
    if (this.storeEntity == event?.entity) {
      this.cacheTableData = this.cacheTableData?.filter(item => item?.id.toString() !== event?.id?.toString());
    }
  }

  private loadDataToStore(data: any[]) {
    // if (this.loadAction && data) {
    //   const field = this.loadAction?.field;
    //   const dynamicAction = createAction(
    //     this.loadAction?.action?.type,
    //     props<{ [other: string]: any }>()
    //   )({[field]: data});
    //   this.store.dispatch(dynamicAction);
    // }
    this.store.dispatch(StoreItemActions.loadStoreItems({storeItems: data, entity: this.storeEntity}));
  }

  private listenToActions() {
    if (this.upsertAction) {
      this.subscriptions$.add(
        this.actions$.pipe(ofType(<any>this.upsertAction)).subscribe(data => {
          if (this.storeEntity == data?.entity) {
            this.upsertData(data?.storeItem)
          }
        })
      );
    }

    if (this.deleteAction) {
      this.subscriptions$.add(
        this.actions$.pipe(ofType(<any>this.deleteAction)).subscribe(data => {
          this.removeData(data)
        })
      );
    }
  }

  private mapper(items: any[]) {
    return this.mapFunction ? items?.map(y => this.mapFunction(y)) : items;
  }

  private async exportExcel() {
    await lastValueFrom(
      this.getHttpData(true).pipe(map(d => {
        if (this.excelData?.length && !this.loading) {
          // console.log('excelData', this.excelData);
          this.excel?.exportExcel(this.excelData, this.tableColumns);
        }
      }))
    );
  }

}

/** Rows match on id, or on uid for entities that only expose a uid. */
function isSameRow(a: any, b: any): boolean {
  if (a?.id != null && b?.id != null) return String(a.id) === String(b.id);
  return a?.uid != null && a.uid === b?.uid;
}
