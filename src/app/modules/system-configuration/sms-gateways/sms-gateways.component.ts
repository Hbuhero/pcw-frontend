import {Component, inject, OnInit} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {Store} from '@ngrx/store';
import {map} from 'rxjs/operators';
import {SharedModule} from '../../../shared/shared.module';
import {GraphqlService} from '../../../services/graphql.service';
import {NotificationService} from '../../../services/notification.service';
import {SettingsService} from '../../../services/settings.service';
import {AppState} from '../../../store';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {selectStoreItems} from '../../../store/entities/store-item/store-item.selectors';
import {DELETE_SMS_CONFIGURATION, SMS_CONFIGURATIONS, SMS_PROVIDERS} from '../../../store/entities/sms-gateway/sms-gateway.graphql';
import {SmsGateway, SmsProvider} from '../../../store/entities/sms-gateway/sms-gateway.model';
import {SmsGatewayAddComponent, SmsGatewayAddDialogData} from './sms-gateway-add/sms-gateway-add.component';
import {TestSmsComponent} from './test-sms/test-sms.component';

/** SMS gateways. A blank gateway setting falls back to the SMS_* environment value. */
@Component({
  selector: 'sms-gateways',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './sms-gateways.component.html',
  styleUrl: './sms-gateways.component.scss',
})
export class SmsGatewaysComponent implements OnInit {
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly graphqlService = inject(GraphqlService);
  private readonly settingsService = inject(SettingsService);
  private readonly notificationService = inject(NotificationService);

  storeEntity = StoreItemEntity.smsGateway;
  managePermission = ['can_manage_notification_config'];
  gateways = toSignal(this.store.select(selectStoreItems(this.storeEntity)), {initialValue: [] as SmsGateway[]});
  providers = toSignal(
    this.graphqlService.queryObservable({query: SMS_PROVIDERS}).pipe(map(({data}: any) => (data?.getSmsProviders?.dataList ?? []) as SmsProvider[])),
    {initialValue: [] as SmsProvider[]},
  );

  ngOnInit(): void {
    this.load();
  }

  /** The whole list again: making one gateway the default clears the flag on the others. */
  load(): void {
    this.store.dispatch(StoreItemActions.getStoreItems({query: SMS_CONFIGURATIONS, entity: this.storeEntity, isNotFiltering: true, filtering: {}}));
  }

  providerName(key: string): string {
    return this.providers().find(p => p.key === key)?.name ?? key;
  }

  onAdd(gateway?: SmsGateway): void {
    this.settingsService
      .openDialogModal({component: SmsGatewayAddComponent, width: '640px', data: {gateway, providers: this.providers(), entity: this.storeEntity} as SmsGatewayAddDialogData})
      .subscribe(() => this.load());
  }

  onTest(gateway: SmsGateway): void {
    this.settingsService.openDialogModal({component: TestSmsComponent, width: '440px', data: gateway});
  }

  onDelete(gateway: SmsGateway): void {
    this.notificationService
      .confirmation({title: `Delete ${gateway.name}?`, message: 'The gateway is removed for good.'})
      .then(({isConfirmed}) => {
        if (!isConfirmed) return;
        this.store.dispatch(
          StoreItemActions.removeStoreItem({mutation: DELETE_SMS_CONFIGURATION, input: {uid: gateway.uid}, id: gateway.id!, entity: this.storeEntity, isInput: false}),
        );
      });
  }
}
