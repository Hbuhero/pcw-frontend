import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatSelectModule} from '@angular/material/select';
import {DataTableComponent} from '../../../shared/components/data-table/data-table.component';
import {DataColumn} from '../../../shared/components/data-table/data-table.model';
import {SearchFieldComponent} from '../../../shared/components/search-field/search-field.component';
import {SelectOption} from '../../../shared/interfaces/data.interfaces';
import {ApiService} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {DialogService} from '../../../services/dialog.service';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {dayRange} from '../../../shared/helpers/date-range';
import {dateTime} from '../../../shared/helpers/format';
import {SENT_NOTIFICATIONS_PAGE} from '../../../store/entities/system-configuration/messaging.graphql';
import {CHANNELS} from '../message-templates/message-template.model';
import {address, channelLabel, outcome, SEND_STATUS, SendStatus, SentMessage, SentMessageDetailData} from './sent-message.model';
import {SentMessageDetailComponent} from './sent-message-detail/sent-message-detail.component';

/** The outbox: every email, text and in-app message, whether it went out, and why not. */
@Component({
  selector: 'pcw-sent-messages-page',
  standalone: true,
  imports: [MatFormFieldModule, MatInputModule, MatSelectModule, DataTableComponent, SearchFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sent-messages.component.html',
  styleUrl: './sent-messages.component.scss',
})
export class SentMessagesComponent {
  private readonly api = inject(ApiService);
  private readonly access = inject(AccessService);
  private readonly dialog = inject(DialogService);

  protected readonly channel = signal<string | null>(null); protected readonly status = signal<SendStatus | null>(null);
  protected readonly from = signal(''); protected readonly to = signal('');
  protected readonly list = pagedList(request => this.api.page<SentMessage>(SENT_NOTIFICATIONS_PAGE, request, {filtering: {
    ...(this.channel() ? {channel: this.channel()} : {}), ...(this.status() ? {status: this.status()} : {}), ...dayRange(this.from(), this.to()),
    ...(request.search ? {search: request.search} : {}),
  }}), {size: 20});

  protected readonly channelOptions: SelectOption<string | null>[] = [{value: null, label: 'Any'}, ...CHANNELS];
  protected readonly statusOptions: SelectOption<SendStatus | null>[] = [{value: null, label: 'Any'},
    ...(Object.keys(SEND_STATUS) as SendStatus[]).map(s => ({value: s, label: SEND_STATUS[s].label}))];
  private readonly canResend = computed(() => this.access.can('can_resend_notification'));

  protected readonly columns: DataColumn[] = [
    {key: 'when', label: 'When'}, {key: 'to', label: 'To'}, {key: 'what', label: 'Message'}, {key: 'channel', label: 'Channel'},
    {key: 'status', label: 'Result', type: 'chip'},
  ];
  protected readonly rows = computed(() => this.list.rows().map(m => ({
    uid: m.uid, item: m, when: dateTime(m.createdAt), to: {text: m.receiverName || m.fullName || address(m) || '—', sub: address(m) || undefined},
    what: {text: m.subject || m.title || '—', sub: m.categoryName || undefined}, channel: channelLabel(m.channel), status: outcome(m),
  })));

  protected set(target: {set(value: never): void}, value: unknown): void { target.set(value as never); void this.list.refresh(); }

  protected async open(message: SentMessage): Promise<void> {
    const resent = await this.dialog.sheet<boolean, SentMessageDetailData>({
      component: SentMessageDetailComponent, data: {message, canResend: this.canResend()}, width: '560px',
    });
    if (resent) void this.list.refresh();
  }
}
