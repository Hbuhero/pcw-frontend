import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, DataColumn, DataTableComponent, DrawerComponent, InputComponent, SearchFieldComponent, SelectComponent, SelectOption,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {ADMIN_STYLES} from '../../../shared/components/admin/admin.styles';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {dayRange} from '../../../shared/helpers/date-range';
import {dateTime} from '../../../shared/helpers/format';
import {RESEND_NOTIFICATION, SENT_NOTIFICATIONS_PAGE} from '../../../store/entities/system-configuration/messaging.graphql';
import {CHANNELS} from './message-templates.page';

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
  template: `
    <section class="card stack">
      <div class="toolbar">
        <ea-search-field class="grow" label="Search" placeholder="Recipient, address or subject" width="100%" [ngModel]="list.search()" (ngModelChange)="list.setSearch($event)"/>
        <ea-select label="Channel" placeholder="Any" [options]="channelOptions" [ngModel]="channel()" (ngModelChange)="set(channel, $event)"/>
        <ea-select label="Result" placeholder="Any" [options]="statusOptions" [ngModel]="status()" (ngModelChange)="set(status, $event)"/>
        <ea-input label="From" type="date" [ngModel]="from()" (ngModelChange)="set(from, $event)"/>
        <ea-input label="To" type="date" [ngModel]="to()" (ngModelChange)="set(to, $event)"/>
      </div>
      <ea-data-table label="Sent messages" [columns]="columns" [rows]="rows()" [clickable]="true" (rowClick)="selected.set($any($event).item)"
        [loading]="list.loading()" [error]="list.error()" (retry)="list.reload()"
        [total]="list.total()" [page]="list.page()" [pageSize]="list.size()" (pageChange)="list.setPage($event)"
        [pageSizeOptions]="[20, 50, 100]" (pageSizeChange)="list.setSize($event)" emptyTitle="No messages match"/>
    </section>

    <ea-drawer [open]="!!selected()" [title]="selected()?.subject || selected()?.title || 'Message'" [sub]="selected() ? outcome(selected()!).label + ' · ' + dateTime(selected()!.createdAt) : null"
               [width]="560" (close)="selected.set(null)">
      @if (selected(); as m) {
        <div class="stack">
          <dl class="facts">
            <dt>To</dt><dd>{{ m.receiverName || m.fullName || '—' }}@if (address(m)) { · {{ address(m) }} }</dd>
            <dt>Channel</dt><dd>{{ channelLabel(m.channel) }}</dd>
            <dt>Kind</dt><dd>{{ m.categoryName || m.category || '—' }}</dd>
            <dt>Attempts</dt><dd>{{ m.attempts }}@if (m.sentTime) { · sent {{ dateTime(m.sentTime) }} }</dd>
            @if (m.remarks) { <dt>Note</dt><dd>{{ m.remarks }}</dd> }
            @if (m.url) { <dt>Link</dt><dd class="mono">{{ m.url }}</dd> }
          </dl>
          @if (m.isRedacted) { <p class="muted">The wording isn't kept for this kind of message because it held a code or other secret.</p> }
          @else { <pre class="code">{{ m.message }}</pre> }
          @if (canResend() && m.status !== 'PENDING' && !m.isRedacted) {
            <div class="actions"><ea-button size="md" icon="send" [busy]="resending()" (pressed)="resend(m)">Send again</ea-button></div>
          }
        </div>
      }
    </ea-drawer>
  `,
  styles: [ADMIN_STYLES],
})
export class SentMessagesPage {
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
