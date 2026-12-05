import {Component, inject} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {Store} from '@ngrx/store';
import {SharedModule} from '../../../shared/shared.module';
import {BtnActions, IconTypeEnum, initializedPageableParameter, SearchCombinationType, SearchDataDtoInput} from '../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType, TableFilter} from '../../../shared/interfaces/table.interface';
import {SettingsService} from '../../../services/settings.service';
import {NotificationService} from '../../../services/notification.service';
import {AppState} from '../../../store';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {CUSTOMER_PAGE, SAVE_CUSTOMER} from '../../../store/entities/customer/customer.graphql';
import {Customer, CustomerMapFunc, CustomerSearch, toCustomerInput} from '../../../store/entities/customer/customer.model';
import {CustomerAddComponent, CustomerAddDialogData} from './customer-add/customer-add.component';

@Component({
  selector: 'customer',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './customer.component.html',
  styleUrl: './customer.component.scss',
})
export class CustomerComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly notificationService = inject(NotificationService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  title = 'Customers';
  addPermission: string[] = ['can_manage_customers'];
  query = CUSTOMER_PAGE;
  mapFunction = CustomerMapFunc;
  searchFields = CustomerSearch;
  // the backend ANDs search fields unless told otherwise; one search term should match any of them
  searchDto: SearchDataDtoInput = {pageableParam: initializedPageableParameter, searchCombinationType: SearchCombinationType.OR};
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;
  storeEntity: StoreItemEntity = StoreItemEntity.customer;

  // keys match the backend `CustomerFilterInput` (getCustomerPageable)
  filters: TableFilter[] = [
    {key: 'includeInactive', label: 'Records', allLabel: 'Active only', options: [{value: true, name: 'Include inactive'}]},
  ];

  tableColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'name', title: 'Customer', sortableColumn: 'name'},
    {keyword: 'tin', title: 'TIN'},
    {keyword: 'modRepresentative', title: 'Representative'},
    {keyword: 'modPhone', title: 'Phone'},
    {keyword: 'modEmail', title: 'Email', sortableColumn: 'email'},
    {keyword: 'modStatus', title: 'Status', sortableColumn: 'active'},
    {keyword: 'actions', title: 'Action', isActionColumn: true},
  ];

  tableActions: BtnActions[] = [
    {
      id: 'more',
      title: 'View more',
      permissions: [],
      icon: 'more_vert',
      iconType: IconTypeEnum.SVG,
      children: [
        {id: 'view', title: 'View', permissions: ['can_view_customers'], icon: 'visibility', iconType: IconTypeEnum.SVG},
        {id: 'edit', title: 'Edit', permissions: ['can_manage_customers'], icon: 'edit', iconType: IconTypeEnum.SVG},
        {
          id: 'archive',
          title: 'Archive',
          permissions: ['can_manage_customers'],
          icon: 'archive',
          iconType: IconTypeEnum.SVG,
          danger: true,
          showFunction: (customer: Customer) => customer?.active !== false,
        },
      ],
    },
  ];

  onAdd(customer?: Customer): void {
    this.settingsService.openDialogModal({
      component: CustomerAddComponent,
      width: '640px',
      data: {customer, entity: this.storeEntity} as CustomerAddDialogData,
    });
  }

  btnClicked(ev: {id: string; data: Customer}): void {
    const customer = ev?.data;
    if (ev?.id === 'view') return this.onView(customer);
    if (ev?.id === 'edit') return this.onAdd(customer);
    if (ev?.id === 'archive') return this.archive(customer);
  }

  onView(customer: Customer): void {
    void this.router.navigate([customer?.uid], {relativeTo: this.route, state: {customer}});
  }

  private archive(customer: Customer): void {
    this.notificationService
      .confirmation({title: 'Archive customer?', message: `${customer?.name || 'This customer'} will be hidden from pickers but kept for history.`})
      .then(({isConfirmed}) => {
        if (!isConfirmed) return;
        this.store.dispatch(
          StoreItemActions.createUpdateStoreItem({
            mutation: SAVE_CUSTOMER,
            input: toCustomerInput(customer, {active: false}),
            entity: this.storeEntity,
            isInput: true,
          }),
        );
      });
  }
}
