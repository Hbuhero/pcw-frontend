import {Component, ViewChild, inject} from '@angular/core';
import {toObservable} from '@angular/core/rxjs-interop';
import {ActivatedRoute, Router} from '@angular/router';
import {map} from 'rxjs';
import {SharedModule} from '../../../shared/shared.module';
import {DataTablePageableComponent} from '../../../shared/components/tables/data-table-pageable/data-table-pageable.component';
import {BtnActions, IconTypeEnum, initializedPageableParameter, SearchDataDtoInput} from '../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType, TableFilter} from '../../../shared/interfaces/table.interface';
import {AccessService} from '../../../services/access.service';
import {DialogService} from '../../../services/dialog.service';
import {MaintenanceService} from '../../../services/maintenance.service';
import {NotificationService} from '../../../services/notification.service';
import {RentalService} from '../../../services/rental.service';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {MAINTENANCE_PAGE} from '../../../store/entities/maintenance/maintenance.graphql';
import {MAINTENANCE_STATUS_OPTIONS, MAINTENANCE_TYPE_OPTIONS, MaintenanceMapFunc, MaintenanceTask} from '../../../store/entities/maintenance/maintenance.model';
import {MaintenanceFormComponent, MaintenanceFormData} from './form/maintenance-form.component';

/** Service work against the physical fleet, separate from customer working hours. */
@Component({
  selector: 'pcw-maintenance-register',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './maintenance.component.html',
  styleUrl: './maintenance.component.scss',
})
export class MaintenanceComponent {
  @ViewChild(DataTablePageableComponent) table?: DataTablePageableComponent;
  protected readonly maintenance = inject(MaintenanceService);
  private readonly rentals = inject(RentalService);
  private readonly access = inject(AccessService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dialog = inject(DialogService);
  private readonly notification = inject(NotificationService);
  private readonly prefix = this.router.url.startsWith('/development/') ? '/development' : '';
  protected readonly metrics = this.maintenance.summary;

  title = 'Maintenance';
  managePermission = ['can_manage_maintenance'];
  query = MAINTENANCE_PAGE;
  mapFunction = MaintenanceMapFunc;
  searchDto: SearchDataDtoInput = {pageableParam: {...initializedPageableParameter, sortBy: 'dueDate'}};
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;
  storeEntity: StoreItemEntity = StoreItemEntity.maintenanceRegister;

  // keys match the backend `MaintenanceFilterInput`
  filters: TableFilter[] = [
    {key: 'status', label: 'State', allLabel: 'Any', options: MAINTENANCE_STATUS_OPTIONS},
    {key: 'taskType', label: 'Task type', allLabel: 'All task types', options: MAINTENANCE_TYPE_OPTIONS},
    {key: 'equipmentUid', label: 'Equipment', allLabel: 'All equipment',
      options: toObservable(this.rentals.equipment).pipe(map(rows => rows.map(row => ({value: row.uid, name: `${row.code} · ${row.name}`}))))},
  ];

  tableColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'reference', title: 'Task', sortableColumn: 'reference'},
    {keyword: 'modType', title: 'Type'},
    {keyword: 'modEquipment', title: 'Equipment'},
    {keyword: 'title', title: 'Work description'},
    {keyword: 'dueDate', title: 'Due', type: TableColumnType.date, sortableColumn: 'dueDate'},
    {keyword: 'modState', title: 'State'},
    {keyword: 'modAssignee', title: 'Responsible'},
    {keyword: 'actions', title: 'Action', isActionColumn: true},
  ];

  tableActions: BtnActions[] = [
    {id: 'start', title: 'Start task', description: 'Start task', permissions: this.managePermission, icon: 'play', iconType: IconTypeEnum.SVG,
      showFunction: (task: MaintenanceTask) => task?.status === 'SCHEDULED'},
  ];

  constructor() {
    void this.maintenance.ensureLoaded();
    void this.rentals.ensureLoaded();
    void this.maintenance.loadSummary();
    const params = this.route.snapshot.queryParamMap;
    if (params.get('schedule') === '1' && this.access.can('can_manage_maintenance')) {
      const incident = this.access.can('can_view_breakdowns') ? params.get('breakdown') || '' : '';
      queueMicrotask(() => void this.onAdd({equipmentUid: params.get('equipment') || '', incidentUid: incident}));
    }
  }

  onView(task: MaintenanceTask): void {
    void this.router.navigate([this.prefix + '/maintenance', task.uid]);
  }

  btnClicked(event: {id: string; data: MaintenanceTask}): void {
    if (event?.id === 'start') void this.start(event.data);
  }

  async onAdd(preset: {equipmentUid?: string; incidentUid?: string} = {}): Promise<void> {
    const task = await this.dialog.open<MaintenanceTask, MaintenanceFormData>({component: MaintenanceFormComponent, data: {preset}, width: '780px'});
    if (!task) return;
    this.notification.successMessage(`${task.reference} scheduled.`);
    this.refresh();
  }

  private async start(task: MaintenanceTask): Promise<void> {
    const confirmed = await this.dialog.confirmation({title: `Start ${task.reference}?`,
      message: 'Starting creates a maintenance downtime block for this machine. Rental work remains separate.', confirmLabel: 'Start task'});
    if (!confirmed) return;
    try {
      await this.maintenance.start(task.uid, task.version, this.access.displayName());
      this.notification.successMessage(`${task.reference} is in progress.`);
      this.refresh();
    } catch (error) {
      this.notification.errorMessage((error as Error).message);
    }
  }

  private refresh(): void {
    this.table?.loadData();
    void this.maintenance.loadSummary();
  }
}
