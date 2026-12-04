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
import {EQUIPMENT_DETAIL, SAVE_EQUIPMENT} from '../../../../store/entities/registers/registers.graphql';
import {EquipmentAddComponent, EquipmentAddData, equipmentInput} from '../equipment-add/equipment-add.component';

type EquipmentRow = Record<string, unknown> & {uid: string; name: string};

const FIELDS: Array<{key: string; label: string}> = [
  {key: 'code', label: 'Equipment code'}, {key: 'name', label: 'Equipment name'},
  {key: 'dailyRate', label: 'Daily rate'}, {key: 'currency', label: 'Currency'},
  {key: 'description', label: 'Description'},
];

@Component({
  selector: 'specific-equipment', standalone: true, imports: [MatButtonModule],
  templateUrl: './specific-equipment.component.html', styleUrl: './specific-equipment.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpecificEquipmentComponent implements OnInit {
  private readonly uid = inject(ActivatedRoute).snapshot.paramMap.get('id') || '';
  private readonly actions$ = inject(Actions);
  private readonly destroyRef = inject(DestroyRef);
  private readonly location = inject(Location);
  private readonly dialog = inject(DialogService);
  private readonly store = inject(Store<AppState>);
  protected readonly access = inject(AccessService);
  /** The record as the store holds it: a save anywhere (the edit dialog, the list) updates this page too. */
  protected readonly row = toSignal(this.store.select(selectFilterStoreItem(StoreItemEntity.equipment, {uid: this.uid})), {initialValue: undefined as EquipmentRow | undefined});
  protected readonly loading = signal(true); protected readonly error = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly fields = FIELDS;

  ngOnInit(): void { void this.init(); }
  private async init(): Promise<void> {
    await this.access.ensureLoaded();
    if (this.canView()) this.load(); else this.loading.set(false);
  }
  protected canView(): boolean { return this.access.can('can_view_equipments'); }
  protected canManage(): boolean { return this.access.can('can_manage_equipments'); }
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
      ref, entity: StoreItemEntity.equipment, query: EQUIPMENT_DETAIL,
      filtering: {uid: this.uid}, isNotFiltering: true, useUpsert: true,
    }));
  }

  protected back(): void { this.location.back(); }

  protected async edit(): Promise<void> {
    const record = this.row(); if (!record || !this.canManage()) return;
    // No reload afterwards: the dialog's save upserts the record, and `row` follows the store.
    await this.dialog.open<boolean, EquipmentAddData>({component: EquipmentAddComponent, data: {record}, width: '640px'});
  }

  protected async archive(): Promise<void> {
    const record = this.row();
    if (!record || !this.canManage() || this.saving() || this.inactive()) return;
    const approved = await this.dialog.confirmation({title: 'Archive equipment?',
      message: 'Existing rentals and work history must keep their references. The server will reject an unsafe change.',
      confirmLabel: 'Archive'});
    if (!approved) return;
    this.saving.set(true);
    const ref = newRequestRef();
    settled(this.actions$, ref).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.saving.set(false));
    this.store.dispatch(StoreItemActions.createUpdateStoreItem({
      ref, entity: StoreItemEntity.equipment, mutation: SAVE_EQUIPMENT, isInput: true,
      input: equipmentInput(record, {uid: record.uid, active: false}),
    }));
  }

  protected display(value: unknown): string { return value === null || value === undefined || value === '' ? '—' : String(value); }
}
