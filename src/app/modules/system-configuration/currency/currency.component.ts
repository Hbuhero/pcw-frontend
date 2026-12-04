import {Component, inject} from '@angular/core';
import {Store} from '@ngrx/store';
import {SharedModule} from '../../../shared/shared.module';
import {BtnActions, IconTypeEnum, initializedPageableParameter, SearchCombinationType, SearchDataDtoInput} from '../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType, TableFilter} from '../../../shared/interfaces/table.interface';
import {SettingsService} from '../../../services/settings.service';
import {NotificationService} from '../../../services/notification.service';
import {AppState} from '../../../store';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {CURRENCY_PAGE, DEACTIVATE_CURRENCY} from '../../../store/entities/currency/currency.graphql';
import {Currency, CurrencyMapFunc, CurrencySearch} from '../../../store/entities/currency/currency.model';
import {CurrencyAddComponent, CurrencyAddDialogData} from './currency-add/currency-add.component';

@Component({
  selector: 'currency',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './currency.component.html',
  styleUrl: './currency.component.scss',
})
export class CurrencyComponent {
  private readonly settingsService = inject(SettingsService);
  private readonly notificationService = inject(NotificationService);
  private readonly store: Store<AppState> = inject(Store<AppState>);

  title = 'Currencies';
  addPermission: string[] = ['can_manage_currencies'];
  query = CURRENCY_PAGE;
  mapFunction = CurrencyMapFunc;
  searchFields = CurrencySearch;
  // the backend ANDs search fields unless told otherwise; one search term should match any of them
  searchDto: SearchDataDtoInput = {pageableParam: initializedPageableParameter, searchCombinationType: SearchCombinationType.OR};
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;
  storeEntity: StoreItemEntity = StoreItemEntity.currency;

  // keys match the backend `CurrencyFilterInput` (getCurrencyPageable)
  filters: TableFilter[] = [
    {key: 'includeInactive', label: 'Records', allLabel: 'Active only', options: [{value: true, name: 'Include inactive'}]},
  ];

  tableColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'code', title: 'Code', sortableColumn: 'code'},
    {keyword: 'name', title: 'Currency', sortableColumn: 'name'},
    {keyword: 'modSymbol', title: 'Symbol'},
    {keyword: 'decimalPlaces', title: 'Decimals'},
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
        {id: 'edit', title: 'Edit', permissions: ['can_manage_currencies'], icon: 'edit', iconType: IconTypeEnum.SVG},
        {
          id: 'deactivate',
          title: 'Deactivate',
          permissions: ['can_manage_currencies'],
          icon: 'archive',
          iconType: IconTypeEnum.SVG,
          danger: true,
          showFunction: (currency: Currency) => currency?.active !== false,
        },
      ],
    },
  ];

  onAdd(currency?: Currency): void {
    this.settingsService.openDialogModal({
      component: CurrencyAddComponent,
      width: '640px',
      data: {currency, entity: this.storeEntity} as CurrencyAddDialogData,
    });
  }

  btnClicked(ev: {id: string; data: Currency}): void {
    const currency = ev?.data;
    if (ev?.id === 'edit') return this.onAdd(currency);
    if (ev?.id === 'deactivate') return this.deactivate(currency);
  }

  private deactivate(currency: Currency): void {
    this.notificationService
      .confirmation({title: 'Deactivate currency?', message: `${currency?.name || 'This currency'} will no longer be offered for new rates; existing prices keep it.`})
      .then(({isConfirmed}) => {
        if (!isConfirmed) return;
        this.store.dispatch(
          StoreItemActions.createUpdateStoreItem({
            mutation: DEACTIVATE_CURRENCY,
            input: {uid: currency?.uid},
            entity: this.storeEntity,
            isInput: false,
          }),
        );
      });
  }
}
