import {Component, computed, inject} from '@angular/core';
import {takeUntilDestroyed, toObservable, toSignal} from '@angular/core/rxjs-interop';
import {MatTabsModule} from '@angular/material/tabs';
import {ActivatedRoute, Router} from '@angular/router';
import {map} from 'rxjs';
import {SharedModule} from '../../../shared/shared.module';
import {Actions, ofType} from '@ngrx/effects';
import {Store} from '@ngrx/store';
import {AppState} from '../../../store';
import {filter} from 'rxjs/operators';
import {BtnActions, IconTypeEnum, initializedPageableParameter, SearchDataDtoInput} from '../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType, TableFilter} from '../../../shared/interfaces/table.interface';
import {darDate} from '../../../shared/helpers/operational-date.helper';
import {canReleaseMachine, canReturnMachine} from '../../../shared/helpers/rental-actions.helper';
import {DialogService} from '../../../services/dialog.service';
import {SettingsService} from '../../../services/settings.service';
import {RentalService} from '../../../services/rental.service';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {RENTAL_PAGE} from '../../../store/entities/rental/rental.graphql';
import {RENTAL_STATUS_OPTIONS, RentalAction, RentalMapFunc, RentalPreview} from '../../../store/entities/rental/rental.model';
import {RentalAddComponent, RentalAddDialogData} from './rental-add/rental-add.component';
import {RentalActionDialogComponent, RentalActionDialogData} from './rental-action-dialog/rental-action-dialog.component';

const ACTIONS: RentalAction[] = ['EXTEND', 'RELEASE', 'RETURN', 'END', 'CANCEL'];
const active = (rental: RentalPreview) => rental?.status === 'ACTIVE';

/** The register's two tabs; `?view=closed` keeps the second one across a visit to a rental and back. */
type RegisterTab = 'active' | 'closed';
const TAB_STATUSES: Record<RegisterTab, string[]> = {active: ['ACTIVE'], closed: ['ENDED', 'CANCELLED']};
const tabFrom = (view: string | null): RegisterTab => (view === 'closed' ? 'closed' : 'active');

/** The rental register: headline counts over the NCC table of agreements. */
@Component({
  selector: 'rental',
  standalone: true,
  imports: [SharedModule, MatTabsModule],
  templateUrl: './rental.component.html',
  styleUrl: './rental.component.scss',
})
export class RentalComponent {
  protected readonly repository = inject(RentalService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly settingsService = inject(SettingsService);
  private readonly dialog = inject(DialogService);
  private readonly store = inject(Store<AppState>);

  protected readonly prefix = this.router.url.startsWith('/development/') ? '/development' : '';
  protected readonly metrics = this.repository.summary;

  title = 'Rentals';
  query = RENTAL_PAGE;
  mapFunction = RentalMapFunc;
  searchDto: SearchDataDtoInput = {pageableParam: {...initializedPageableParameter, sortBy: 'startDate'}};
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;
  storeEntity: StoreItemEntity = StoreItemEntity.rentalRegister;

  protected readonly tab = toSignal(this.route.queryParamMap.pipe(map((params) => tabFrom(params.get('view')))),
    {initialValue: tabFrom(this.route.snapshot.queryParamMap.get('view'))});
  protected readonly tabs = computed(() => [
    {key: 'active' as RegisterTab, label: 'Active', count: this.metrics().active},
    {key: 'closed' as RegisterTab, label: 'Ended & cancelled', count: this.metrics().closed},
  ]);
  /** One table for both tabs: the tab is a fixed filter sent with every page (`statuses`). */
  protected readonly tabFiltering = computed(() => ({statuses: TAB_STATUSES[this.tab()]}));

  // keys match the backend `RentalFilterInput`
  private readonly customerFilter: TableFilter = {key: 'customerUid', label: 'Customer', allLabel: 'All customers',
    options: toObservable(this.repository.customers).pipe(map(rows => rows.map(row => ({value: row.uid, name: row.name}))))};
  private readonly tabFilters: Record<RegisterTab, TableFilter[]> = {
    // Status would add nothing on the Active tab; on the other it tells ended from cancelled.
    active: [this.customerFilter],
    closed: [
      {key: 'status', label: 'Status', allLabel: 'Ended or cancelled', options: RENTAL_STATUS_OPTIONS.filter((option) => option.value !== 'ACTIVE')},
      this.customerFilter,
    ],
  };
  protected readonly filters = computed(() => this.tabFilters[this.tab()]);

  tableColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'modReference', title: 'Rental', sortableColumn: 'reference'},
    {keyword: 'modCustomer', title: 'Customer / site'},
    {keyword: 'modEquipment', title: 'Equipment'},
    {keyword: 'startDate', title: 'Start', type: TableColumnType.date, sortableColumn: 'startDate'},
    {keyword: 'modEnd', title: 'Planned end'},
    {keyword: 'modStatus', title: 'Status', sortableColumn: 'status'},
    {keyword: 'actions', title: 'Action', isActionColumn: true},
  ];

  // Ids are the rental action dialog's actions, plus view and log-work. Each shows only when it applies.
  tableActions: BtnActions[] = [
    {
      id: 'more',
      title: 'View more',
      permissions: [],
      icon: 'more_vert',
      iconType: IconTypeEnum.SVG,
      children: [
        {id: 'view', title: 'View', permissions: ['can_view_rentals'], icon: 'visibility', iconType: IconTypeEnum.SVG},
        {id: 'log-work', title: 'Log work', permissions: ['can_write_workdays'], icon: 'plus', iconType: IconTypeEnum.SVG, showFunction: active},
        {
          id: 'EXTEND', title: 'Planned end date', permissions: ['can_manage_rentals'], icon: 'calendar_today', iconType: IconTypeEnum.SVG,
          showFunction: active,
        },
        {
          id: 'RELEASE', title: 'Release a machine', permissions: ['can_manage_rentals'], icon: 'logout', iconType: IconTypeEnum.SVG,
          showFunction: (rental: RentalPreview) => active(rental) && canReleaseMachine(rental, darDate()),
        },
        {
          id: 'RETURN', title: 'Return a machine', permissions: ['can_manage_rentals'], icon: 'undo', iconType: IconTypeEnum.SVG,
          showFunction: (rental: RentalPreview) => active(rental) && canReturnMachine(rental, darDate()),
        },
        {id: 'END', title: 'End rental', permissions: ['can_manage_rentals'], icon: 'check', iconType: IconTypeEnum.SVG, showFunction: active},
        {
          id: 'CANCEL', title: 'Cancel rental', permissions: ['can_manage_rentals'], icon: 'close', iconType: IconTypeEnum.SVG, danger: true,
          showFunction: active,
        },
      ],
    },
  ];

  constructor() {
    void this.repository.ensureLoaded();
    void this.repository.loadSummary();
    const open = this.route.snapshot.queryParamMap.get('open');
    if (open) queueMicrotask(() => void this.router.navigate([this.prefix + '/rentals', open]));
    // A rental created or changed here moves the headline counts, and may belong to the other tab now.
    inject(Actions).pipe(
      ofType(StoreItemActions.upsertStoreItem),
      filter((action) => action.entity === this.storeEntity),
      takeUntilDestroyed(),
    ).subscribe((action) => {
      void this.repository.loadSummary();
      this.keepToTab(action.storeItem);
    });
  }

  protected setTab(key: RegisterTab): void {
    if (key === this.tab()) return;
    void this.router.navigate([], {relativeTo: this.route, queryParams: {view: key === 'active' ? null : key}, queryParamsHandling: 'merge'});
  }

  /**
   * The table upserts every saved row into what it shows. A rental ended or cancelled from the Active tab
   * leaves it; one created while Ended & cancelled is open switches to Active, where it now lives.
   */
  private keepToTab(saved: unknown): void {
    const rows = (Array.isArray(saved) ? saved : [saved]) as Array<{id?: string; uid?: string; status?: string}>;
    const tab = this.tab();
    if (tab === 'closed' && rows.some((row) => row?.status === 'ACTIVE')) return this.setTab('active');
    const leaving = rows.filter((row) => row?.status && !TAB_STATUSES[tab].includes(row.status));
    // After the table's own handler of this same upsert has added the row, not before.
    if (leaving.length) queueMicrotask(() => leaving.forEach((row) =>
      this.store.dispatch(StoreItemActions.deleteStoreItem({id: String(row.id ?? row.uid), entity: this.storeEntity}))));
  }

  btnClicked(ev: {id: string; data: RentalPreview}): void {
    const rental = ev?.data;
    if (!rental) return;
    if (ev.id === 'view') return this.onView(rental);
    if (ev.id === 'log-work') {
      void this.router.navigate([this.prefix + '/work-logs'], {queryParams: {rental: rental.uid, log: 1}});
      return;
    }
    if (ACTIONS.includes(ev.id as RentalAction)) void this.runAction(ev.id as RentalAction, rental);
  }

  onView(row: RentalPreview): void {
    void this.router.navigate([this.prefix + '/rentals', row.uid]);
  }

  /** The dialog reloads the rental when it saves, which refreshes this row and the counts. */
  private async runAction(action: RentalAction, rental: RentalPreview): Promise<void> {
    await this.dialog.open<boolean, RentalActionDialogData>({component: RentalActionDialogComponent, data: {action, rental}, width: '560px'});
  }

  onAdd(): void {
    this.settingsService.openDialogModal({
      component: RentalAddComponent,
      width: '1050px',
      data: {entity: this.storeEntity} as RentalAddDialogData,
    });
  }
}
