import {Component, inject} from '@angular/core';
import {SharedModule} from '../../../shared/shared.module';
import {initializedPageableParameter, SearchCombinationType, SearchDataDtoInput} from '../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType, TableFilter} from '../../../shared/interfaces/table.interface';
import {SettingsService} from '../../../services/settings.service';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {CHANNEL_OPTIONS} from '../../../store/entities/message-template/message-template.model';
import {SENT_NOTIFICATIONS_PAGE} from '../../../store/entities/sent-message/sent-message.graphql';
import {SEND_STATUS, SendStatus, SentMessage, SentMessageMapFunc, SentMessageSearch} from '../../../store/entities/sent-message/sent-message.model';
import {SentMessageDetailComponent} from './sent-message-detail/sent-message-detail.component';

/** The outbox: every email, text and in-app message, whether it went out, and why not. */
@Component({
  selector: 'sent-messages',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './sent-messages.component.html',
  styleUrl: './sent-messages.component.scss',
})
export class SentMessagesComponent {
  private readonly settingsService = inject(SettingsService);

  title = 'Sent Messages';
  query = SENT_NOTIFICATIONS_PAGE;
  mapFunction = SentMessageMapFunc;
  searchFields = SentMessageSearch;
  searchDto: SearchDataDtoInput = {pageableParam: initializedPageableParameter, searchCombinationType: SearchCombinationType.OR};
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;
  storeEntity: StoreItemEntity = StoreItemEntity.sentMessage;

  // keys match the backend `NotificationFilterInput` (getNotificationsPageable)
  filters: TableFilter[] = [
    {key: 'channel', label: 'Channel', allLabel: 'Any', options: CHANNEL_OPTIONS},
    {key: 'status', label: 'Result', allLabel: 'Any', options: (Object.keys(SEND_STATUS) as SendStatus[]).map(s => ({value: s, name: SEND_STATUS[s].label}))},
  ];

  tableColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'createdAt', title: 'When', type: TableColumnType.date, sortableColumn: 'createdAt'},
    {keyword: 'modTo', title: 'To'},
    {keyword: 'modAddress', title: 'Address'},
    {keyword: 'modWhat', title: 'Message'},
    {keyword: 'modChannel', title: 'Channel', sortableColumn: 'channel'},
    {keyword: 'modStatus', title: 'Result', sortableColumn: 'status'},
  ];

  onView(message: SentMessage): void {
    this.settingsService.openDialogModal({component: SentMessageDetailComponent, width: '560px', data: message});
  }
}
