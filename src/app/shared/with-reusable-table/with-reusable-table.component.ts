import {
  Component,
  Input,
  Output,
  EventEmitter,
  HostListener,
} from '@angular/core';
import { ColumnConfig, TableAction } from './table.model';
import { DataTableActionButton } from '../components/paginated-table/paginated-data-table/action-button.model';
import {Tone} from '../ui/tone';

@Component({
  selector: 'app-with-reusable-table',
  standalone: false,
  templateUrl: './with-reusable-table.component.html',
  styleUrl: './with-reusable-table.component.scss',
})
export class WithReusableTableComponent {
  @Input() title: string = '';
  @Input() description: string = '';
  @Input() tabs: { label: string; count?: number }[] = [];
  @Input() columns: ColumnConfig[] = [];
  @Input() dataSource: any[] = [];
  @Input() query: string = '';
  readonly pageSizes = [10,25, 50];
  @Input() menuActions: DataTableActionButton[] = [];

  @Output() actionClick = new EventEmitter<any>();

  selectedTab: string = 'All';
  pageSize: number = 50;
  activeMenuIndex: number | null = null;

  @HostListener('document:click')
  closeMenu() {
    this.activeMenuIndex = null;
  }

  get filteredDataSource(): any[] {
    let result = this.dataSource;

    if (this.selectedTab && this.selectedTab !== 'All') {
      const statusColumn = this.columns.find((col) => col.type === 'status');
      if (statusColumn) {
        result = result.filter(
          (row) =>
            row[statusColumn.key]?.toLowerCase() ===
            this.selectedTab.toLowerCase(),
        );
      }
    }

    if (!this.query || this.query.trim() === '') {
      return result;
    }

    const lowQuery = this.query.toLowerCase().trim();

    return result.filter((row) => {
      const searchInValue = (val: any): boolean => {
        if (!val) return false;
        if (typeof val === 'string' || typeof val === 'number') {
          return val.toString().toLowerCase().includes(lowQuery);
        }
        if (typeof val === 'object') {
          return Object.values(val).some((nestedVal) =>
            searchInValue(nestedVal),
          );
        }
        return false;
      };

      return Object.values(row).some((value) => searchInValue(value));
    });
  }

  onTabChange(label: string): void {
    this.selectedTab = label;
  }

  /** Status chip tone: active green, waiting amber, revoked or expired rose, claim accent. */
  statusTone(status: string): Tone {
    const s = status?.toLowerCase() || '';
    if (s.includes('active')) return 'green';
    if (s.includes('issued') || s.includes('arrival') || s.includes('pending')) return 'amber';
    if (s.includes('revoked') || s.includes('expired') || s.includes('rejected')) return 'rose';
    if (s.includes('claim')) return 'accent';
    return 'neutral';
  }

  readonly sizeOptions = [10, 25, 50].map(v => ({value: v, label: String(v)}));

  toggleMenu(index: number, event: Event) {
    event.stopPropagation();
    this.activeMenuIndex = this.activeMenuIndex === index ? null : index;
  }

  onMenuAction(actionString: string, row: any, event: Event) {
    event.stopPropagation();
    this.activeMenuIndex = null;
    this.actionClick.emit({ action: actionString, value: row });
  }
  onAction(type: string, row: any) {
    this.actionClick.emit({ action: type, value: row });
  }
}
