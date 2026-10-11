import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { TableColumn } from "../paginated-data-table/paginated-table-configuration.model";

export interface TableConf {
  density: 'default' | 'table-comfortable' | 'table-compact',
  viewMode: 'table' | 'card',
  selectedColumn: string[]
}

@Component({
  selector: 'app-paginated-data-table-configs',
  standalone: false,
  templateUrl: './paginated-data-table-configs.component.html',
  styleUrl: './paginated-data-table-configs.component.scss'
})
export class PaginatedDataTableConfigsComponent implements OnChanges {
  density: 'default' | 'table-comfortable' | 'table-compact' = 'default';
  viewMode: 'table' | 'card' = 'table';

  @Output() tableConfigs = new EventEmitter<TableConf>();
  @Input() tableColumns: TableColumn[];
  @Input() selectedTableColumns: string[];

  selectedColumn: string[];


  ngOnChanges(changes: SimpleChanges) {
    if (changes['selectedTableColumns']) {
      this.selectedColumn = changes['selectedTableColumns'].currentValue;
    }
  }

  protected readonly densities = [
    {value: 'default', label: 'Default'},
    {value: 'table-comfortable', label: 'Comfortable'},
    {value: 'table-compact', label: 'Compact'},
  ];
  protected readonly views = [
    {value: 'table', label: 'Table'},
    {value: 'card', label: 'Cards'},
  ];

  keepOpen(event: MouseEvent) {
    event.stopPropagation(); // stops menu from auto closing
  }

  densityChange(event) {
    if (!!event?.value) {
      this.density = event?.value;
      this.apply();
    }
  }

  viewModeChange(event) {
    if (!!event?.value) {
      this.viewMode = event?.value;
      this.apply();
    }
  }


  apply() {
    this.tableConfigs.emit({
      density: this.density,
      viewMode: this.viewMode,
      selectedColumn: this.selectedColumn
    })
  }

  isColumnVisible(col: string): boolean {
    if (!this.selectedColumn?.length) return;
    return this.selectedColumn?.indexOf(col) > -1;
  }

  onChange(uniqueId: string, $event) {
    if (!this.selectedColumn?.length) return;
    if ($event.checked) {
      const index = this.selectedColumn?.indexOf(uniqueId);
      if (index < 0) {
        this.selectedColumn.push(uniqueId);
      }
    } else {
      const index = this.selectedColumn?.indexOf(uniqueId);
      if (index > -1) {
        this.selectedColumn.splice(index, 1);
      }
    }
    this.apply();
  }

}
