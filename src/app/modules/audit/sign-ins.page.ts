import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  CheckboxComponent, DataColumn, DataTableComponent, InputComponent, SearchFieldComponent, SelectComponent, SelectOption, TabOption, TabsComponent,
} from '../../shared/ui';
import {ApiService} from '../../services/api.service';
import {ADMIN_STYLES} from '../../shared/components/admin/admin.styles';
import {pagedList} from '../../shared/components/admin/paged-list';
import {dateTime, enumLabel} from '../../shared/helpers/format';
import {AUTH_EVENTS_PAGE, LOGIN_HISTORY_PAGE} from '../../store/entities/audit/audit.graphql';
import {dayRange} from '../../shared/helpers/date-range';

interface Login { id: string; loggedInAt: string; ipAddress: string; browser: string; os: string; device: string; provider: string; isNewDevice: boolean; userName: string; userEmail: string; label: string; }
interface AuthEvent { uid: string; email: string; eventType: string; status: string; ipAddress: string; errorMessage: string; createdAt: string; userName: string | null; }

const EVENTS = ['TokenGenerated', 'TokenRefreshed', 'TokenRevoked', 'FailedLogin', 'AccountLocked', 'Registered', 'Invited', 'PasswordChanged',
  'PasswordResetRequested', 'PasswordResetCompleted', 'MfaEnabled', 'MfaDisabled', 'MfaFailed', 'MfaReset', 'MfaRecoveryCodeUsed',
  'SessionRevoked', 'SessionsRevoked', 'EmailChanged', 'ConsentGranted'];
const words = (value: string) => value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());

/** Everyone's sign-ins and authentication events (failed logins, lockouts, password and two-factor changes). */
@Component({
  selector: 'pcw-sign-ins-page',
  standalone: true,
  imports: [FormsModule, CheckboxComponent, DataTableComponent, InputComponent, SearchFieldComponent, SelectComponent, TabsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card stack">
      <pcw-tabs label="Sign-in records" [options]="views" [active]="view()" (activeChange)="switchView($any($event))"/>
      <div class="toolbar">
        <ea-search-field class="grow" label="Search" placeholder="Name, email or IP address" width="100%" [ngModel]="search()" (ngModelChange)="setSearch($event)"/>
        @if (view() === 'events') {
          <ea-select label="Event" placeholder="Any" [searchable]="true" [options]="eventOptions" [ngModel]="eventType()" (ngModelChange)="set(eventType, $event)"/>
        } @else {
          <ea-checkbox label="New devices only" [ngModel]="newDevice()" (ngModelChange)="set(newDevice, $event)"/>
        }
        <ea-input label="From" type="date" [ngModel]="from()" (ngModelChange)="set(from, $event)"/>
        <ea-input label="To" type="date" [ngModel]="to()" (ngModelChange)="set(to, $event)"/>
      </div>
      @if (view() === 'logins') {
        <ea-data-table label="Sign-ins" [columns]="loginColumns" [rows]="loginRows()" [loading]="logins.loading()" [error]="logins.error()" (retry)="logins.reload()"
          [total]="logins.total()" [page]="logins.page()" [pageSize]="logins.size()" (pageChange)="logins.setPage($event)" emptyTitle="No sign-ins match"/>
      } @else {
        <ea-data-table label="Authentication events" [columns]="eventColumns" [rows]="eventRows()" [loading]="events.loading()" [error]="events.error()" (retry)="events.reload()"
          [total]="events.total()" [page]="events.page()" [pageSize]="events.size()" (pageChange)="events.setPage($event)" emptyTitle="No events match"/>
      }
    </section>
  `,
  styles: [ADMIN_STYLES, `.toolbar ea-checkbox { align-self:center; }`],
})
export class SignInsPage {
  private readonly api = inject(ApiService);
  protected readonly view = signal<'logins' | 'events'>('logins');
  protected readonly views: TabOption[] = [{key: 'logins', label: 'Sign-ins'}, {key: 'events', label: 'Authentication events'}];
  protected readonly search = signal(''); protected readonly from = signal(''); protected readonly to = signal('');
  protected readonly newDevice = signal(false); protected readonly eventType = signal<string | null>(null);
  protected readonly eventOptions: SelectOption<string | null>[] = [{value: null, label: 'Any'}, ...EVENTS.map(e => ({value: e, label: words(e)}))];

  protected readonly logins = pagedList(request => this.api.page<Login>(LOGIN_HISTORY_PAGE, request, {filtering: {
    ...dayRange(this.from(), this.to()), ...(this.search().trim() ? {search: this.search().trim()} : {}), ...(this.newDevice() ? {isNewDevice: true} : {}),
  }}), {size: 20});
  protected readonly events = pagedList(request => this.api.page<AuthEvent>(AUTH_EVENTS_PAGE, request, {filtering: {
    ...dayRange(this.from(), this.to()), ...(this.search().trim() ? {search: this.search().trim()} : {}), ...(this.eventType() ? {eventType: this.eventType()} : {}),
  }}), {size: 20, immediate: false});

  protected readonly loginColumns: DataColumn[] = [
    {key: 'when', label: 'When'}, {key: 'who', label: 'Person', flex: 2}, {key: 'device', label: 'Device'}, {key: 'ip', label: 'IP address'}, {key: 'flag', label: '', type: 'chip'},
  ];
  protected readonly loginRows = computed(() => this.logins.rows().map(r => ({
    uid: r.id, when: dateTime(r.loggedInAt), who: {text: r.userName || r.userEmail, sub: r.userEmail},
    device: {text: r.label || [r.browser, r.os].filter(Boolean).join(' on ') || '—', sub: r.provider || undefined}, ip: r.ipAddress || '—',
    flag: r.isNewDevice ? {label: 'New device', tone: 'amber'} : null,
  })));
  protected readonly eventColumns: DataColumn[] = [
    {key: 'when', label: 'When'}, {key: 'event', label: 'Event'}, {key: 'who', label: 'Person', flex: 2}, {key: 'status', label: 'Result', type: 'chip'}, {key: 'ip', label: 'IP address'},
  ];
  protected readonly eventRows = computed(() => this.events.rows().map(r => ({
    uid: r.uid, when: dateTime(r.createdAt), event: {text: words(r.eventType ?? ''), sub: r.errorMessage || undefined},
    who: {text: r.userName || r.email || '—', sub: r.userName ? r.email : undefined},
    status: {label: enumLabel(r.status), tone: /fail|denied|lock|block/i.test(`${r.status} ${r.eventType}`) ? 'rose' : 'green'}, ip: r.ipAddress || '—',
  })));

  private eventsLoaded = false;
  protected switchView(view: 'logins' | 'events'): void {
    this.view.set(view);
    if (view === 'events' && !this.eventsLoaded) { this.eventsLoaded = true; void this.events.reload(); }
  }

  private timer: ReturnType<typeof setTimeout> | null = null;
  protected setSearch(value: string): void {
    this.search.set(value); if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.refresh(), 300);
  }
  protected set(target: {set(value: never): void}, value: unknown): void { target.set(value as never); this.refresh(); }
  private refresh(): void { void this.logins.refresh(); if (this.eventsLoaded) void this.events.refresh(); }
}
