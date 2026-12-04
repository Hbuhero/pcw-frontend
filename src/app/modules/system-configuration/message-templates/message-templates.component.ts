import {Component, computed, inject, OnInit, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {Store} from '@ngrx/store';
import {map} from 'rxjs/operators';
import {SharedModule} from '../../../shared/shared.module';
import {DataColumn, TableRowAction} from '../../../shared/components/data-table/data-table.model';
import {GraphqlService} from '../../../services/graphql.service';
import {NotificationService} from '../../../services/notification.service';
import {SettingsService} from '../../../services/settings.service';
import {AppState} from '../../../store';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {selectStoreItems} from '../../../store/entities/store-item/store-item.selectors';
import {DELETE_NOTIFICATION_TEMPLATE, NOTIFICATION_CATEGORIES, NOTIFICATION_TEMPLATES} from '../../../store/entities/message-template/message-template.graphql';
import {Channel, CHANNEL_OPTIONS, channelLabel, MessageCategory, MessageTemplate} from '../../../store/entities/message-template/message-template.model';
import {MessageTemplateAddComponent, MessageTemplateAddDialogData} from './message-template-add/message-template-add.component';

/** The wording of each kind of message, per channel. A saved template replaces the built-in wording. */
@Component({
  selector: 'message-templates',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './message-templates.component.html',
  styleUrl: './message-templates.component.scss',
})
export class MessageTemplatesComponent implements OnInit {
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly graphqlService = inject(GraphqlService);
  private readonly settingsService = inject(SettingsService);
  private readonly notificationService = inject(NotificationService);

  storeEntity = StoreItemEntity.messageTemplate;
  managePermission = ['can_manage_notification_config'];
  channelFilter = [{value: null, name: 'Any'}, ...CHANNEL_OPTIONS];
  filter = signal('');
  channel = signal<Channel | null>(null);

  templates = toSignal(this.store.select(selectStoreItems(this.storeEntity)), {initialValue: [] as MessageTemplate[]});
  categories = toSignal(
    this.graphqlService.queryObservable({query: NOTIFICATION_CATEGORIES}).pipe(map(({data}: any) => (data?.getNotificationCategories?.dataList ?? []) as MessageCategory[])),
    {initialValue: [] as MessageCategory[]},
  );

  columns: DataColumn[] = [
    {key: 'name', label: 'Template'}, {key: 'kind', label: 'Kind of message'}, {key: 'channel', label: 'Channel'}, {key: 'state', label: '', type: 'chip'},
  ];
  rows = computed(() => {
    const term = this.filter().trim().toLowerCase();
    return (this.templates() ?? [])
      .filter((t: MessageTemplate) => !this.channel() || t.channel === this.channel())
      .filter((t: MessageTemplate) => !term || `${t.name} ${t.categoryName} ${t.category} ${t.subject}`.toLowerCase().includes(term))
      .map((t: MessageTemplate) => ({
        uid: t.uid, template: t, name: {text: t.name, sub: t.subject || undefined, strong: true}, kind: t.categoryName || t.category || '—',
        channel: channelLabel(t.channel), state: t.isActive ? null : {label: 'Not in use', tone: 'neutral'},
      }));
  });
  rowActions = (): TableRowAction[] => [
    {key: 'edit', label: 'Edit', icon: 'edit'},
    {key: 'delete', label: 'Delete', icon: 'trash', danger: true},
  ];

  ngOnInit(): void {
    this.store.dispatch(StoreItemActions.getStoreItems({query: NOTIFICATION_TEMPLATES, entity: this.storeEntity, isNotFiltering: true, filtering: {}}));
  }

  onAdd(template?: MessageTemplate): void {
    this.settingsService.openDialogModal({
      component: MessageTemplateAddComponent,
      width: '640px',
      data: {template, categories: this.categories(), entity: this.storeEntity} as MessageTemplateAddDialogData,
    });
  }

  onRowAction({row, key}: {row: any; key: string}): void {
    if (key === 'edit') return this.onAdd(row.template);
    if (key === 'delete') return this.onDelete(row.template);
  }

  private onDelete(template: MessageTemplate): void {
    this.notificationService
      .confirmation({title: `Delete ${template.name}?`, message: 'Messages of this kind go back to the built-in wording.'})
      .then(({isConfirmed}) => {
        if (!isConfirmed) return;
        this.store.dispatch(
          StoreItemActions.removeStoreItem({mutation: DELETE_NOTIFICATION_TEMPLATE, input: {uid: template.uid}, id: template.id!, entity: this.storeEntity, isInput: false}),
        );
      });
  }
}
