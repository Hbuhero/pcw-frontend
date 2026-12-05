import {Component, inject} from '@angular/core';
import {takeUntilDestroyed, toObservable} from '@angular/core/rxjs-interop';
import {ActivatedRoute, Router} from '@angular/router';
import {map} from 'rxjs';
import {SharedModule} from '../../../shared/shared.module';
import {Actions, ofType} from '@ngrx/effects';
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

/** The rental register: headline counts over the NCC table of agreements. */
@Component({
  selector: 'rental',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './rental.component.html',
  styleUrl: './rental.component.scss',
})
export class RentalComponent {
  protected readonly repository = inject(RentalService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly settingsService = inject(SettingsService);
  private readonly dialog = inject(DialogService);

  protected readonly prefix = this.router.url.startsWith('/development/') ? '/development' : '';
  protected readonly metrics = this.repository.summary;

  title = 'Rentals';
  query = RENTAL_PAGE;
  mapFunction = RentalMapFunc;
  searchDto: SearchDataDtoInput = {pageableParam: {...initializedPageableParameter, sortBy: 'startDate'}};
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;
  storeEntity: StoreItemEntity = StoreItemEntity.rentalRegister;

  // keys match the backend `RentalFilterInput`
  filters: TableFilter[] = [
    {key: 'status', label: 'Status', allLabel: 'Any', options: RENTAL_STATUS_OPTIONS},
    {key: 'customerUid', label: 'Customer', allLabel: 'All customers',
      options: toObservable(this.repository.customers).pipe(map(rows => rows.map(row => ({value: row.uid, name: row.name}))))},
  ];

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
    // A rental created or changed here moves the headline counts.
    inject(Actions).pipe(
      ofType(StoreItemActions.upsertStoreItem),
      filter((action) => action.entity === this.storeEntity),
      takeUntilDestroyed(),
    ).subscribe(() => void this.repository.loadSummary());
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
