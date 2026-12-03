import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatSelectModule} from '@angular/material/select';
import {MatTabsModule} from '@angular/material/tabs';
import {DataTableComponent} from '../../../shared/components/data-table/data-table.component';
import {DataColumn} from '../../../shared/components/data-table/data-table.model';
import {SearchFieldComponent} from '../../../shared/components/search-field/search-field.component';
import {SelectOption} from '../../../shared/interfaces/data.interfaces';
import {ApiService} from '../../../services/api.service';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {dateTime, enumLabel} from '../../../shared/helpers/format';
import {AUTH_EVENTS_PAGE, LOGIN_HISTORY_PAGE} from '../../../store/entities/audit/audit.graphql';
import {dayRange} from '../../../shared/helpers/date-range';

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
  imports: [MatCheckboxModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatTabsModule, DataTableComponent, SearchFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sign-ins.component.html',
  styleUrl: './sign-ins.component.scss',
})
export class SignInsComponent {
  private readonly api = inject(ApiService);
  protected readonly view = signal<'logins' | 'events'>('logins');
  protected readonly views: {key: 'logins' | 'events'; label: string}[] = [{key: 'logins', label: 'Sign-ins'}, {key: 'events', label: 'Authentication events'}];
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
    {key: 'when', label: 'When'}, {key: 'who', label: 'Person'}, {key: 'device', label: 'Device'}, {key: 'ip', label: 'IP address'}, {key: 'flag', label: '', type: 'chip'},
  ];
  protected readonly loginRows = computed(() => this.logins.rows().map(r => ({
    uid: r.id, when: dateTime(r.loggedInAt), who: {text: r.userName || r.userEmail, sub: r.userEmail},
    device: {text: r.label || [r.browser, r.os].filter(Boolean).join(' on ') || '—', sub: r.provider || undefined}, ip: r.ipAddress || '—',
    flag: r.isNewDevice ? {label: 'New device', tone: 'amber'} : null,
  })));
  protected readonly eventColumns: DataColumn[] = [
    {key: 'when', label: 'When'}, {key: 'event', label: 'Event'}, {key: 'who', label: 'Person'}, {key: 'status', label: 'Result', type: 'chip'}, {key: 'ip', label: 'IP address'},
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
