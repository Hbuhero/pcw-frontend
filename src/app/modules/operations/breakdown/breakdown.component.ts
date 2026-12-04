import {Component, inject} from '@angular/core';
import {toObservable} from '@angular/core/rxjs-interop';
import {Router} from '@angular/router';
import {map} from 'rxjs';
import {SharedModule} from '../../../shared/shared.module';
import {initializedPageableParameter, SearchDataDtoInput} from '../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType, TableFilter} from '../../../shared/interfaces/table.interface';
import {AccessService} from '../../../services/access.service';
import {RentalService} from '../../../services/rental.service';
import {WorkLogService} from '../../../services/work-log.service';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {INCIDENT_PAGE} from '../../../store/entities/work-log/work-log.graphql';
import {BREAKDOWN_STATE_OPTIONS, BreakdownMapFunc, IncidentResponse} from '../../../store/entities/work-log/work-log.model';

/** Physical equipment faults and their repair; new breakdowns are recorded through Work Log. */
@Component({
  selector: 'pcw-breakdown-register',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './breakdown.component.html',
  styleUrl: './breakdown.component.scss',
})
export class BreakdownComponent {
  private readonly access = inject(AccessService);
  private readonly rentals = inject(RentalService);
  protected readonly work = inject(WorkLogService);
  private readonly router = inject(Router);
  private readonly prefix = this.router.url.startsWith('/development/') ? '/development' : '';
  protected readonly metrics = this.work.incidentSummary;

  title = 'Breakdowns';
  recordPermission = ['can_write_breakdowns'];
  /** Recording one writes a work-log entry too: ngx-permissions matches any code, so the second is checked here. */
  protected get cannotRecord(): boolean { return !this.access.can('can_write_workdays'); }
  query = INCIDENT_PAGE;
  mapFunction = BreakdownMapFunc;
  searchDto: SearchDataDtoInput = {pageableParam: {...initializedPageableParameter, sortBy: 'occurredAt'}};
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;
  storeEntity: StoreItemEntity = StoreItemEntity.breakdownRegister;

  // keys match the backend `BreakdownFilterInput`
  filters: TableFilter[] = [
    {key: 'open', label: 'State', allLabel: 'Any', options: BREAKDOWN_STATE_OPTIONS},
    {key: 'equipmentUid', label: 'Equipment', allLabel: 'All equipment',
      options: toObservable(this.rentals.equipment).pipe(map(rows => rows.map(row => ({value: row.uid, name: `${row.code} · ${row.name}`}))))},
  ];

  tableColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'modTitle', title: 'Breakdown', sortableColumn: 'reference'},
    {keyword: 'occurredAt', title: 'Occurred', type: TableColumnType.date, sortableColumn: 'occurredAt'},
    {keyword: 'modEquipment', title: 'Machine'},
    {keyword: 'modRental', title: 'Rental'},
    {keyword: 'description', title: 'Incident'},
    {keyword: 'modRepair', title: 'Repair'},
    {keyword: 'modReplacement', title: 'Replacement'},
  ];

  constructor() {
    void this.rentals.ensureLoaded();
    void this.work.loadIncidentSummary();
  }

  onView(row: IncidentResponse): void {
    void this.router.navigate([this.prefix + '/breakdowns', row.uid]);
  }

  onRecord(): void {
    void this.router.navigate([this.prefix + '/work-logs'], {queryParams: {log: 1, mode: 'BREAKDOWN'}});
  }
}
