import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, DataColumn, DataTableComponent, DrawerComponent, InputComponent, SearchFieldComponent, SelectComponent, SelectOption,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {dayRange} from '../../../shared/helpers/date-range';
import {dateTime} from '../../../shared/helpers/format';
import {RESEND_NOTIFICATION, SENT_NOTIFICATIONS_PAGE} from '../../../store/entities/system-configuration/messaging.graphql';
import {CHANNELS} from '../message-templates/message-templates.component';

type Status = 'PENDING' | 'SENT' | 'FAILED' | 'SKIPPED';
interface SentMessage {
  uid: string; createdAt: string; channel: string; category: string; categoryName: string | null; status: Status; title: string; subject: string;
  message: string; url: string; emailTo: string; phoneTo: string; fullName: string; attempts: number; remarks: string; sentTime: string | null;
  isRedacted: boolean; receiverName: string | null;
}
const STATUS: Record<Status, {label: string; tone: string}> = {
  PENDING: {label: 'Waiting', tone: 'amber'}, SENT: {label: 'Sent', tone: 'green'}, FAILED: {label: 'Failed', tone: 'rose'}, SKIPPED: {label: 'Skipped', tone: 'neutral'},
};

/** The outbox: every email, text and in-app message, whether it went out, and why not. */
@Component({
  selector: 'pcw-sent-messages-page',
  standalone: true,
  imports: [FormsModule, ButtonComponent, DataTableComponent, DrawerComponent, InputComponent, SearchFieldComponent, SelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sent-messages.component.html',
  styleUrl: './sent-messages.component.scss',
})
export class SentMessagesComponent {
  private readonly api = inject(ApiService);
  private readonly access = inject(AccessService);
  private readonly toast = inject(NotificationService);
  protected readonly dateTime = dateTime;

  protected readonly channel = signal<string | null>(null); protected readonly status = signal<Status | null>(null);
  protected readonly from = signal(''); protected readonly to = signal('');
  protected readonly list = pagedList(request => this.api.page<SentMessage>(SENT_NOTIFICATIONS_PAGE, request, {filtering: {
    ...(this.channel() ? {channel: this.channel()} : {}), ...(this.status() ? {status: this.status()} : {}), ...dayRange(this.from(), this.to()),
    ...(request.search ? {search: request.search} : {}),
  }}), {size: 20});

  protected readonly channelOptions: SelectOption<string | null>[] = [{value: null, label: 'Any'}, ...CHANNELS];
  protected readonly statusOptions: SelectOption<Status | null>[] = [{value: null, label: 'Any'},
    ...(Object.keys(STATUS) as Status[]).map(s => ({value: s, label: STATUS[s].label}))];
  protected readonly selected = signal<SentMessage | null>(null);
  protected readonly resending = signal(false);
  protected readonly canResend = computed(() => this.access.can('can_resend_notification'));

  protected readonly columns: DataColumn[] = [
    {key: 'when', label: 'When'}, {key: 'to', label: 'To', flex: 2}, {key: 'what', label: 'Message', flex: 2}, {key: 'channel', label: 'Channel'},
    {key: 'status', label: 'Result', type: 'chip'},
  ];
  protected readonly rows = computed(() => this.list.rows().map(m => ({
    uid: m.uid, item: m, when: dateTime(m.createdAt), to: {text: m.receiverName || m.fullName || this.address(m) || '—', sub: this.address(m) || undefined},
    what: {text: m.subject || m.title || '—', sub: m.categoryName || undefined}, channel: this.channelLabel(m.channel), status: this.outcome(m),
  })));

  protected set(target: {set(value: never): void}, value: unknown): void { target.set(value as never); void this.list.refresh(); }
  protected outcome(m: SentMessage): {label: string; tone: string} { return STATUS[m.status] ?? {label: m.status, tone: 'neutral'}; }
  protected channelLabel(channel: string): string { return CHANNELS.find(c => c.value === channel)?.label ?? channel; }
  protected address(m: SentMessage): string { return m.channel === 'SMS' ? m.phoneTo : m.channel === 'EMAIL' ? m.emailTo : ''; }

  protected async resend(m: SentMessage): Promise<void> {
    this.resending.set(true);
    try {
      const {message} = await this.api.run(RESEND_NOTIFICATION, {uid: m.uid});
      this.toast.successSnackbar(message); this.selected.set(null); void this.list.refresh();
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.resending.set(false); }
  }
}
