import {Component, inject} from '@angular/core';
import {toObservable} from '@angular/core/rxjs-interop';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {map} from 'rxjs';
import {SharedModule} from '../../../shared/shared.module';
import {initializedPageableParameter, SearchDataDtoInput} from '../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType, TableFilter} from '../../../shared/interfaces/table.interface';
import {AccessService} from '../../../services/access.service';
import {DialogService} from '../../../services/dialog.service';
import {RentalService} from '../../../services/rental.service';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {RENTAL_PAGE} from '../../../store/entities/rental/rental.graphql';
import {RENTAL_STATUS_OPTIONS, RentalMapFunc, RentalPreview} from '../../../store/entities/rental/rental.model';
import {RentalFormComponent} from './form/rental-form.component';

/** The rental register: headline counts over the NCC table of agreements. */
@Component({
  selector: 'pcw-rental-register',
  standalone: true,
  imports: [SharedModule, RouterLink],
  templateUrl: './rental.component.html',
  styleUrl: './rental.component.scss',
})
export class RentalComponent {
  protected readonly access = inject(AccessService);
  protected readonly repository = inject(RentalService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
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
    {keyword: 'modWorkLog', title: 'Work log'},
  ];

  constructor() {
    void this.repository.ensureLoaded();
    void this.repository.loadSummary();
    const open = this.route.snapshot.queryParamMap.get('open');
    if (open) queueMicrotask(() => void this.router.navigate([this.prefix + '/rentals', open]));
  }

  onView(row: RentalPreview): void {
    void this.router.navigate([this.prefix + '/rentals', row.uid]);
  }

  async onAdd(): Promise<void> {
    const uid = await this.dialog.open<string>({component: RentalFormComponent, width: '1050px'});
    if (uid) void this.router.navigate([this.prefix + '/rentals', uid]);
  }
}
