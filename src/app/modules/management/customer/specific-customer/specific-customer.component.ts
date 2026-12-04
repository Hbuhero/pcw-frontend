import {ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal} from '@angular/core';
import {takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop';
import {Location} from '@angular/common';
import {ActivatedRoute} from '@angular/router';
import {MatButtonModule} from '@angular/material/button';
import {Store} from '@ngrx/store';
import {Actions} from '@ngrx/effects';
import {AccessService} from '../../../../services/access.service';
import {DialogService} from '../../../../services/dialog.service';
import {AppState} from '../../../../store';
import {isFailure, settled, StoreItemActions} from '../../../../store/entities/store-item/store-item.actions';
import {newRequestRef, StoreItemEntity} from '../../../../store/entities/store-item/store-item.model';
import {selectFilterStoreItem} from '../../../../store/entities/store-item/store-item.selectors';
import {CUSTOMER_DETAIL, SAVE_CUSTOMER} from '../../../../store/entities/customer/customer.graphql';
import {Customer, toCustomerInput} from '../../../../store/entities/customer/customer.model';
import {CustomerAddComponent, CustomerAddDialogData} from '../customer-add/customer-add.component';
import {SettingsService} from '../../../../services/settings.service';

type CustomerRow = Record<string, unknown> & {uid: string; name: string};

const FIELDS: Array<{key: string; label: string}> = [
  {key: 'name', label: 'Customer name'}, {key: 'tin', label: 'TIN'},
  {key: 'phone', label: 'Phone'}, {key: 'email', label: 'Email'},
  {key: 'address', label: 'Address'}, {key: 'identificationReference', label: 'Reference'},
];

@Component({
  selector: 'specific-customer', standalone: true, imports: [MatButtonModule],
  templateUrl: './specific-customer.component.html', styleUrl: './specific-customer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpecificCustomerComponent implements OnInit {
  private readonly uid = inject(ActivatedRoute).snapshot.paramMap.get('id') || '';
  private readonly actions$ = inject(Actions);
  private readonly destroyRef = inject(DestroyRef);
  private readonly location = inject(Location);
  private readonly dialog = inject(DialogService);
  private readonly settingsService = inject(SettingsService);
  private readonly store = inject(Store<AppState>);
  protected readonly access = inject(AccessService);
  /** The record as the store holds it: a save anywhere (the edit dialog, the list) updates this page too. */
  protected readonly row = toSignal(this.store.select(selectFilterStoreItem(StoreItemEntity.customer, {uid: this.uid})), {initialValue: undefined as CustomerRow | undefined});
  protected readonly loading = signal(true); protected readonly error = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly fields = FIELDS;

  ngOnInit(): void { void this.init(); }

  private async init(): Promise<void> {
    await this.access.ensureLoaded();
    if (this.canView()) this.load(); else this.loading.set(false);
  }
  protected canView(): boolean { return this.access.can('can_view_customers'); }
  protected canManage(): boolean { return this.access.can('can_manage_customers'); }
  protected inactive(): boolean { return this.row()?.['active'] === false; }

  /** Read the record into the store (upserted, so the list's page is left alone). */
  protected load(): void {
    this.loading.set(true); this.error.set(null);
    const ref = newRequestRef();
    settled(this.actions$, ref).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(outcome => {
      this.loading.set(false);
      if (isFailure(outcome)) this.error.set(outcome.message);
      else if (!this.row()) this.error.set('This record could not be found.');
    });
    this.store.dispatch(StoreItemActions.getStoreItems({
      ref, entity: StoreItemEntity.customer, query: CUSTOMER_DETAIL,
      filtering: {uid: this.uid}, isNotFiltering: true, useUpsert: true,
    }));
  }

  protected back(): void { this.location.back(); }

  protected async edit(): Promise<void> {
    const record = this.row(); if (!record || !this.canManage()) return;
    // No reload afterwards: the dialog's save upserts the record, and `row` follows the store.
    this.settingsService.openDialogModal({
      component: CustomerAddComponent, width: '640px',
      data: {customer: record as Customer, entity: StoreItemEntity.customer} as CustomerAddDialogData,
    });
  }

  protected async archive(): Promise<void> {
    const record = this.row();
    if (!record || !this.canManage() || this.saving() || this.inactive()) return;
    const approved = await this.dialog.confirmation({title: 'Archive customer?',
      message: 'Existing rentals and work history must keep their references. The server will reject an unsafe change.',
      confirmLabel: 'Archive'});
    if (!approved) return;
    this.saving.set(true);
    const ref = newRequestRef();
    settled(this.actions$, ref).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.saving.set(false));
    this.store.dispatch(StoreItemActions.createUpdateStoreItem({
      ref, entity: StoreItemEntity.customer, mutation: SAVE_CUSTOMER, isInput: true,
      input: toCustomerInput(record as Customer, {active: false}),
    }));
  }

  protected display(value: unknown): string { return value === null || value === undefined || value === '' ? '—' : String(value); }
}
