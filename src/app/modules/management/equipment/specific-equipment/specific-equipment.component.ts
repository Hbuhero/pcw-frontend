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
import {EQUIPMENT_DETAIL, SAVE_EQUIPMENT} from '../../../../store/entities/equipment/equipment.graphql';
import {Equipment, toEquipmentInput} from '../../../../store/entities/equipment/equipment.model';
import {EquipmentAddComponent, EquipmentAddDialogData} from '../equipment-add/equipment-add.component';

const FIELDS: Array<{key: keyof Equipment; label: string}> = [
  {key: 'code', label: 'Equipment code'},
  {key: 'name', label: 'Equipment name'},
  {key: 'dailyRate', label: 'Daily rate'},
  {key: 'currency', label: 'Currency'},
  {key: 'description', label: 'Description'},
];

/** One equipment, read from the store: a save anywhere (the edit dialog, the list) updates this page too. */
@Component({
  selector: 'specific-equipment',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './specific-equipment.component.html',
  styleUrl: './specific-equipment.component.scss',
})
export class SpecificEquipmentComponent implements OnInit {
  private readonly uid = inject(ActivatedRoute).snapshot.paramMap.get('id') || '';
  private readonly location = inject(Location);
  private readonly settingsService = inject(SettingsService);
  private readonly notificationService = inject(NotificationService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  protected readonly access = inject(AccessService);
  protected readonly storeEntity = StoreItemEntity.equipment;
  protected readonly record = toSignal(this.store.select(selectFilterStoreItem(this.storeEntity, {uid: this.uid})), {initialValue: undefined});
  protected readonly fields = FIELDS;
  managePermission: string[] = ['can_manage_equipments'];

  ngOnInit(): void {
    void this.init();
  }

  private async init(): Promise<void> {
    await this.access.ensureLoaded();
    if (this.canView()) this.load();
  }

  canView(): boolean {
    return this.access.can('can_view_equipments');
  }

  get equipment(): Equipment | undefined {
    return this.record() as Equipment | undefined;
  }

  load(): void {
    this.store.dispatch(StoreItemActions.getStoreItems({
      query: EQUIPMENT_DETAIL,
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
      component: EquipmentAddComponent,
      width: '640px',
      data: {equipment: this.equipment, entity: this.storeEntity} as EquipmentAddDialogData,
    });
  }

  archive(): void {
    const equipment = this.equipment;
    if (!equipment) return;
    this.notificationService
      .confirmation({title: 'Archive equipment?', message: `${equipment.name || 'This equipment'} will be hidden from pickers but kept for history.`})
      .then(({isConfirmed}) => {
        if (!isConfirmed) return;
        this.store.dispatch(StoreItemActions.createUpdateStoreItem({
          mutation: SAVE_EQUIPMENT,
          input: toEquipmentInput(equipment, {active: false}),
          entity: this.storeEntity,
          isInput: true,
        }));
      });
  }

  display(value: unknown): string {
    return value === null || value === undefined || value === '' ? '—' : String(value);
  }
}
