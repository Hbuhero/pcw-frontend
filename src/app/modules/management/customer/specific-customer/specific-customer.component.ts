import {Component, inject, OnInit} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {Location} from '@angular/common';
import {ActivatedRoute} from '@angular/router';
import {Store} from '@ngrx/store';
import {SharedModule} from '../../../../shared/shared.module';
import {AccessService} from '../../../../services/access.service';
import {NotificationService} from '../../../../services/notification.service';
import {SettingsService} from '../../../../services/settings.service';
import {AppState} from '../../../../store';
import {StoreItemActions} from '../../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../../store/entities/store-item/store-item.model';
import {selectFilterStoreItem} from '../../../../store/entities/store-item/store-item.selectors';
import {CUSTOMER_DETAIL, SAVE_CUSTOMER} from '../../../../store/entities/customer/customer.graphql';
import {Customer, toCustomerInput} from '../../../../store/entities/customer/customer.model';
import {CustomerAddComponent, CustomerAddDialogData} from '../customer-add/customer-add.component';

const FIELDS: Array<{key: keyof Customer; label: string}> = [
  {key: 'name', label: 'Customer name'},
  {key: 'tin', label: 'TIN'},
  {key: 'phone', label: 'Phone'},
  {key: 'email', label: 'Email'},
  {key: 'address', label: 'Address'},
  {key: 'identificationReference', label: 'Reference'},
];

/** One customer, read from the store: a save anywhere (the edit dialog, the list) updates this page too. */
@Component({
  selector: 'specific-customer',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './specific-customer.component.html',
  styleUrl: './specific-customer.component.scss',
})
export class SpecificCustomerComponent implements OnInit {
  private readonly uid = inject(ActivatedRoute).snapshot.paramMap.get('id') || '';
  private readonly location = inject(Location);
  private readonly settingsService = inject(SettingsService);
  private readonly notificationService = inject(NotificationService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  protected readonly access = inject(AccessService);
  protected readonly storeEntity = StoreItemEntity.customer;
  protected readonly record = toSignal(this.store.select(selectFilterStoreItem(this.storeEntity, {uid: this.uid})), {initialValue: undefined});
  protected readonly fields = FIELDS;
  managePermission: string[] = ['can_manage_customers'];

  ngOnInit(): void {
    void this.init();
  }

  private async init(): Promise<void> {
    await this.access.ensureLoaded();
    if (this.canView()) this.load();
  }

  canView(): boolean {
    return this.access.can('can_view_customers');
  }

  get customer(): Customer | undefined {
    return this.record() as Customer | undefined;
  }

  load(): void {
    this.store.dispatch(StoreItemActions.getStoreItems({
      query: CUSTOMER_DETAIL,
      entity: this.storeEntity,
      filtering: {uid: this.uid},
      isNotFiltering: true,
      useUpsert: true,
    }));
  }

  back(): void {
    this.location.back();
  }

  edit(): void {
    this.settingsService.openDialogModal({
      component: CustomerAddComponent,
      width: '640px',
      data: {customer: this.customer, entity: this.storeEntity} as CustomerAddDialogData,
    });
  }

  archive(): void {
    const customer = this.customer;
    if (!customer) return;
    this.notificationService
      .confirmation({title: 'Archive customer?', message: `${customer.name || 'This customer'} will be hidden from pickers but kept for history.`})
      .then(({isConfirmed}) => {
        if (!isConfirmed) return;
        this.store.dispatch(StoreItemActions.createUpdateStoreItem({
          mutation: SAVE_CUSTOMER,
          input: toCustomerInput(customer, {active: false}),
          entity: this.storeEntity,
          isInput: true,
        }));
      });
  }

  display(value: unknown): string {
    return value === null || value === undefined || value === '' ? '—' : String(value);
  }
}
