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
import {OPERATOR_PAGE, SAVE_OPERATOR} from '../../../store/entities/operator/operator.graphql';
import {Operator, OperatorMapFunc, OperatorSearch, toOperatorInput} from '../../../store/entities/operator/operator.model';
import {OperatorAddComponent, OperatorAddDialogData} from './operator-add/operator-add.component';

@Component({
  selector: 'operator',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './operator.component.html',
  styleUrl: './operator.component.scss',
})
export class OperatorComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly notificationService = inject(NotificationService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  title = 'Operators';
  addPermission: string[] = ['can_manage_operators'];
  query = OPERATOR_PAGE;
  mapFunction = OperatorMapFunc;
  searchFields = OperatorSearch;
  // the backend ANDs search fields unless told otherwise; one search term should match any of them
  searchDto: SearchDataDtoInput = {pageableParam: initializedPageableParameter, searchCombinationType: SearchCombinationType.OR};
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;
  storeEntity: StoreItemEntity = StoreItemEntity.operator;

  // keys match the backend `OperatorFilterInput` (getOperatorPageable)
  filters: TableFilter[] = [
    {key: 'includeInactive', label: 'Records', allLabel: 'Active only', options: [{value: true, name: 'Include inactive'}]},
  ];

  tableColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'name', title: 'Operator', sortableColumn: 'name'},
    {keyword: 'modPhone', title: 'Phone'},
    {keyword: 'modDateOfBirth', title: 'Date of Birth', sortableColumn: 'dateOfBirth'},
    {keyword: 'modLicence', title: 'Licence No.', sortableColumn: 'licenceNumber'},
    {keyword: 'modEquipment', title: 'Can Operate'},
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
        {id: 'view', title: 'View', permissions: ['can_view_operators'], icon: 'visibility', iconType: IconTypeEnum.SVG},
        {id: 'edit', title: 'Edit', permissions: ['can_manage_operators'], icon: 'edit', iconType: IconTypeEnum.SVG},
        {
          id: 'deactivate',
          title: 'Deactivate',
          permissions: ['can_manage_operators'],
          icon: 'archive',
          iconType: IconTypeEnum.SVG,
          danger: true,
          showFunction: (operator: Operator) => operator?.active !== false,
        },
      ],
    },
  ];

  onAdd(operator?: Operator): void {
    this.settingsService.openDialogModal({
      component: OperatorAddComponent,
      width: '640px',
      data: {operator, entity: this.storeEntity} as OperatorAddDialogData,
    });
  }

  btnClicked(ev: {id: string; data: Operator}): void {
    const operator = ev?.data;
    if (ev?.id === 'view') return this.onView(operator);
    if (ev?.id === 'edit') return this.onAdd(operator);
    if (ev?.id === 'deactivate') return this.deactivate(operator);
  }

  onView(operator: Operator): void {
    void this.router.navigate([operator?.uid], {relativeTo: this.route, state: {operator}});
  }

  private deactivate(operator: Operator): void {
    this.notificationService
      .confirmation({title: 'Deactivate operator?', message: `${operator?.name || 'This operator'} will no longer be offered for new assignments; past work keeps the name.`})
      .then(({isConfirmed}) => {
        if (!isConfirmed) return;
        this.store.dispatch(
          StoreItemActions.createUpdateStoreItem({
            mutation: SAVE_OPERATOR,
            input: toOperatorInput(operator, {active: false}),
            entity: this.storeEntity,
            isInput: true,
          }),
        );
      });
  }
}
