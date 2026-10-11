import { Component, EventEmitter, Output } from '@angular/core';

@Component({
    selector: 'app-reports-filter',
    templateUrl: './reports-filter.component.html',
    styleUrl: './reports-filter.component.scss',
    standalone: false
})
export class ReportsFilterComponent {
  @Output() applyFilters = new EventEmitter();
  @Output() exportReport = new EventEmitter<{ format: string; columns: any }>();

  readonly categories = [
    {value: 'attendance', label: 'Attendance', note: 'Daily check-ins and exceptions'},
    {value: 'leave', label: 'Leave', note: 'Requests and balances'},
    {value: 'devices', label: 'Devices', note: 'Kiosk uptime and failed scans'},
  ];
  readonly statuses = [
    {value: 'ontime', label: 'On time'},
    {value: 'late', label: 'Late'},
    {value: 'absent', label: 'Absent'},
    {value: 'leave', label: 'On leave'},
  ];

  selectedCategory: string;
  selectedStatus: string;
  startDate: Date;
  endDate: Date;
  searchKeyword: string;
  exportColumns: {[key: string]: boolean} = { name: true, status: true };

  onApplyFilters() {
    this.applyFilters.emit({
      category: this.selectedCategory,
      startDate: this.startDate,
      endDate: this.endDate,
      status: this.selectedStatus,
      keyword: this.searchKeyword,
    });
  }

  onExport(format: string) {
    this.exportReport.emit({ format, columns: this.exportColumns });
  }
}
