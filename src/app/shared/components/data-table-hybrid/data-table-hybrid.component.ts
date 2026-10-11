import {
  Component,
  ContentChild,
  EventEmitter,
  HostListener,
  Input,
  OnDestroy,
  OnInit,
  Output,
  TemplateRef,
  ViewChild,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { MatTableDataSource } from '@angular/material/table';
import { MatSort, Sort, SortDirection } from '@angular/material/sort';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { SelectionModel } from '@angular/cdk/collections';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import type * as XLSX from 'xlsx';
import {PageResult, SearchFieldsDtoInput} from "../../../common/interfaces/global-interfaces";
import {SettingsService} from "../../../services/settings.service";
import {PaginationService} from "../../../services/pagination.service";
import {fadeIn} from "../../animations/basic-animation";

@Component({
    selector: 'app-data-table-hybrid',
    templateUrl: './data-table-hybrid.component.html',
    styleUrls: ['./data-table-hybrid.component.scss'],
    animations: [fadeIn],
    standalone: false
})
export class DataTableHybridComponent implements OnInit, OnDestroy {
  @Input() tableData: any;
  @Input() isPageable = false;
  @Input() columnHeader;
  @Input() hasActionsColumn = true;
  @Input() hasCheckBoxColumn = false;
  @Input() hasReportDownload = false;
  @Input() itemsPerPage = 10;
  @Input() loadingState: boolean = false;
  selectedColumns: string[] = [];
  @Input() hasColumnFilter: boolean = false;
  objectKeys = Object.keys;
  listData: MatTableDataSource<any>;
  searchKey: string;
  @ViewChild(MatSort, { static: true }) sort: MatSort;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ContentChild(TemplateRef, { static: true }) actions: TemplateRef<any>;
  subscriptions: Subscription = new Subscription();
  actionColumn: boolean;
  reportFormats = ['xlsx', 'pdf']

  pageSize: number;
  pageSizeOptions: number[];

  @Input() searchFields: SearchFieldsDtoInput[] = [];
  @Input() searchDelayTime: number = 2000;

  @Output() pageable = new EventEmitter<number>();

  @Output() selectionChange = new EventEmitter<any>();
  selection = new SelectionModel<any>(true, []);

  @Input() currentSort = { sortBy: 'id', sortDirection: 'desc' };
  currentSearch = null;
  pageParam: PageResult

  listTableData: any = [];
  filteredData: any = [];

  selectedFormat: 'pdf' | 'xlsx' = 'xlsx'

  constructor(private router: Router, private activatedRoute: ActivatedRoute, private paginationService: PaginationService,
    private settingsService: SettingsService) {
      this.router.events.subscribe((event) => {
        if (event instanceof NavigationEnd) {

          this.hasReportDownload = this.activatedRoute.snapshot.url.join('/').includes('reports');
        }
      });
    }


    getSN(index: number) {
    return this.isPageable ? index + 1 + ((this.pageParam.number - 1) * this.itemsPerPage) : index + 1
    }

  formatOptions() {
    return (this.reportFormats || []).map((f: string) => ({value: f, label: String(f).toUpperCase()}));
  }
  ngOnInit(): void {

    this.pageParam = this.paginationService.getPage();

    this.actionColumn = this.hasActionsColumn;
    this.subscriptions.add(
      this.tableData?.subscribe((data) => {
        this.listTableData = data;
        this.filteredData = data;

        this.listData = new MatTableDataSource(data);
        this.listData.sort = this.sort;

        this.pageParam = this.paginationService.getPage()

        // if (!this.isPageable) this.listData.paginator = this.paginator;
        // else {
        //   let page = this.paginationService.getPage();
        //   if (page) {
        //     this.dataLength = page.totalElements;
        //     this.pageSize = page.size;
        //   }
        // }

      })
    );

    this.applySorting();

    this.subscriptions.add(
      this.selection.changed.subscribe((selectedRow) => {
        if (selectedRow) {
          const action = selectedRow?.removed.length == 0 ? 'ADD' : 'REMOVE';
          this.selectionChange.emit({
            action,
            selected:
              action === 'ADD' ? selectedRow.added[0] : selectedRow.removed[0],
          });
        }
      })
    );
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }

  sortChange(e) {
    this.currentSort = { sortBy: e.active, sortDirection: e.direction };
  }

  filterTable() {
    if (this.searchKey !== '') {
      this.filteredData = this.listTableData.filter((obj) => {
        return Object.values(obj).some((value) => {
          if (typeof value === 'string') {
            return value
              .toLowerCase()
              .includes(this.searchKey.trim().toLowerCase());
          }
          return false;
        });
      });
    } else {
      this.filteredData = [...this.listTableData];
    }

    this.listData.filter = this.searchKey.trim().toLowerCase();

    if (this.searchKey) {
      this.currentSearch = this.searchFields.map((field) => ({
        ...field,
        fieldValue: this.searchKey,
      }));
    }

  }

  timerRunning: boolean;
  delayedFilter() {
    if (this.timerRunning) return;
    this.timerRunning = true;

    let timer = setTimeout(
      () => {
        this.filterTable();
        this.timerRunning = false;
      },
      this.isPageable ? this.searchDelayTime : 0
    );
  }

  onSearchClear() {
    this.searchKey = '';
    this.filterTable();
  }

  handlePage(e?: 'nextPage' | 'prevPage') {
    if (!this.isPageable) return;
    this.pageable.emit(e === 'nextPage' ? this.pageParam.nextPageNumber : this.pageParam.previousPageNumber);
  }

  // trigger = 0;
  // triggerTimer;
  // // @ts-ignore
  // viewDetails(data) {
  //   if (++this.trigger < SECRECT_CLICK_THRESHOLD) return false;
  //   if (!this.triggerTimer)
  //     this.triggerTimer = setInterval(() => {
  //       this.trigger = 0;
  //     }, CLICK_RESET_TIME);
  //
  //   this.settingsService.openDialogModal({
  //     component: AllDetailsComponentComponent,
  //     width: '70%',
  //     panelClass: ['full-screen-dialog'],
  //     height: '100%',
  //     position: { top: '0', right: '0' },
  //     // width: '70%',
  //     // height: '90%',
  //     data: data,
  //   });
  // }

  applySorting() {
    const { sortBy, sortDirection } = this.currentSort;
    const sortState: Sort = {
      active: sortBy,
      direction: sortDirection as SortDirection,
    };
    this.sort.active = sortState.active;
    this.sort.direction = sortState.direction;
    this.sort.sortChange.emit(sortState);
  }

  updateListData() {
    this.listData = this.tableData.filter((row) => {
      for (const column of this.selectedColumns) {
        if (!row.hasOwnProperty(column)) {
          return false;
        }
      }
      return true;
    });
  }

  async downloadReport() {

    switch (this.selectedFormat) {
      case 'pdf':
        var content = document.getElementById('table-content').innerHTML;
        var originalContent = document.body.innerHTML;


        document.body.innerHTML = content;
        window.print();
        document.body.innerHTML = originalContent;

        break;

      case 'xlsx':
        const XLSX = await import('xlsx');
        let element = document.getElementById('excel-table');
        const ws: XLSX.WorkSheet =XLSX.utils.table_to_sheet(element);

        /* generate workbook and add the worksheet */
        const wb: XLSX.WorkBook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

        let today = this.settingsService.formatDateStartWithYearAndDash(new Date())
        let fileName = `eSPSS_${today}.xlsx`
        XLSX.writeFile(wb, fileName);
        break;

    }


  }
}
