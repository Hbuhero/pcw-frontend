import {Component, inject, OnInit} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {Store} from '@ngrx/store';
import {SharedModule} from '../../../shared/shared.module';
import {StatusChipComponent} from '../../../shared/components/status-chip/status-chip.component';
import {NotificationService} from '../../../services/notification.service';
import {SettingsService} from '../../../services/settings.service';
import {AppState} from '../../../store';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {selectStoreItems} from '../../../store/entities/store-item/store-item.selectors';
import {DELETE_EMAIL_CONFIGURATION, EMAIL_CONFIGURATIONS} from '../../../store/entities/email-server/email-server.graphql';
import {EmailServer} from '../../../store/entities/email-server/email-server.model';
import {EmailServerAddComponent, EmailServerAddDialogData} from './email-server-add/email-server-add.component';
import {TestEmailComponent} from './test-email/test-email.component';

/** SMTP servers outgoing mail goes through. The default one is used unless a message names another. */
@Component({
  selector: 'email-servers',
  standalone: true,
  imports: [SharedModule, StatusChipComponent],
  templateUrl: './email-servers.component.html',
  styleUrl: './email-servers.component.scss',
})
export class EmailServersComponent implements OnInit {
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly settingsService = inject(SettingsService);
  private readonly notificationService = inject(NotificationService);

  storeEntity = StoreItemEntity.emailServer;
  managePermission = ['can_manage_notification_config'];
  servers = toSignal(this.store.select(selectStoreItems(this.storeEntity)), {initialValue: [] as EmailServer[]});

  ngOnInit(): void {
    this.load();
  }

  /** The whole list again: making one server the default clears the flag on the others. */
  load(): void {
    this.store.dispatch(StoreItemActions.getStoreItems({query: EMAIL_CONFIGURATIONS, entity: this.storeEntity, isNotFiltering: true, filtering: {}}));
  }

  onAdd(server?: EmailServer): void {
    this.settingsService
      .openDialogModal({component: EmailServerAddComponent, width: '640px', data: {server, entity: this.storeEntity} as EmailServerAddDialogData})
      .subscribe(() => this.load());
  }

  onTest(server: EmailServer): void {
    this.settingsService.openDialogModal({component: TestEmailComponent, width: '440px', data: server});
  }

  onDelete(server: EmailServer): void {
    this.notificationService
      .confirmation({
        title: `Delete ${server.name}?`,
        message: server.isDefault ? 'This is the default server. Mail falls back to the environment settings until you choose another.' : 'The server is removed for good.',
      })
      .then(({isConfirmed}) => {
        if (!isConfirmed) return;
        this.store.dispatch(
          StoreItemActions.removeStoreItem({mutation: DELETE_EMAIL_CONFIGURATION, input: {uid: server.uid}, id: server.id!, entity: this.storeEntity, isInput: false}),
        );
      });
  }
}
