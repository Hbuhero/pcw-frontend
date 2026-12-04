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
import {EQUIPMENT_PAGE, SAVE_EQUIPMENT} from '../../../store/entities/equipment/equipment.graphql';
import {Equipment, EquipmentMapFunc, EquipmentSearch, toEquipmentInput} from '../../../store/entities/equipment/equipment.model';
import {EquipmentAddComponent, EquipmentAddDialogData} from './equipment-add/equipment-add.component';

@Component({
  selector: 'equipment',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './equipment.component.html',
  styleUrl: './equipment.component.scss',
})
export class EquipmentComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly notificationService = inject(NotificationService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  title = 'Equipment';
  addPermission: string[] = ['can_manage_equipments'];
  query = EQUIPMENT_PAGE;
  mapFunction = EquipmentMapFunc;
  searchFields = EquipmentSearch;
  // the backend ANDs search fields unless told otherwise; one search term should match any of them
  searchDto: SearchDataDtoInput = {pageableParam: initializedPageableParameter, searchCombinationType: SearchCombinationType.OR};
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;
  storeEntity: StoreItemEntity = StoreItemEntity.equipment;

  // keys match the backend `EquipmentFilterInput` (getEquipmentPageable)
  filters: TableFilter[] = [
    {key: 'includeInactive', label: 'Records', allLabel: 'Active only', options: [{value: true, name: 'Include inactive'}]},
  ];

  tableColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'code', title: 'Code', sortableColumn: 'code'},
    {keyword: 'name', title: 'Equipment', sortableColumn: 'name'},
    {keyword: 'modRate', title: 'Daily rate'},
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
        {id: 'view', title: 'View', permissions: ['can_view_equipments'], icon: 'visibility', iconType: IconTypeEnum.SVG},
        {id: 'edit', title: 'Edit', permissions: ['can_manage_equipments'], icon: 'edit', iconType: IconTypeEnum.SVG},
        {
          id: 'archive',
          title: 'Archive',
          permissions: ['can_manage_equipments'],
          icon: 'archive',
          iconType: IconTypeEnum.SVG,
          danger: true,
          showFunction: (equipment: Equipment) => equipment?.active !== false,
        },
      ],
    },
  ];

  onAdd(equipment?: Equipment): void {
    this.settingsService.openDialogModal({
      component: EquipmentAddComponent,
      width: '640px',
      data: {equipment, entity: this.storeEntity} as EquipmentAddDialogData,
    });
  }

  btnClicked(ev: {id: string; data: Equipment}): void {
    const equipment = ev?.data;
    if (ev?.id === 'view') return this.onView(equipment);
    if (ev?.id === 'edit') return this.onAdd(equipment);
    if (ev?.id === 'archive') return this.archive(equipment);
  }

  onView(equipment: Equipment): void {
    void this.router.navigate([equipment?.uid], {relativeTo: this.route, state: {equipment}});
  }

  private archive(equipment: Equipment): void {
    this.notificationService
      .confirmation({title: 'Archive equipment?', message: `${equipment?.name || 'This equipment'} will be hidden from pickers but kept for history.`})
      .then(({isConfirmed}) => {
        if (!isConfirmed) return;
        this.store.dispatch(
          StoreItemActions.createUpdateStoreItem({
            mutation: SAVE_EQUIPMENT,
            input: toEquipmentInput(equipment, {active: false}),
            entity: this.storeEntity,
            isInput: true,
          }),
        );
      });
  }
}
