import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {DataColumn, DataTableComponent, TabsComponent, TabOption} from '../../../shared/ui';
import {ApiService} from '../../../services/api.service';
import {ADMIN_STYLES} from '../../../shared/components/admin/admin.styles';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {dateTime, enumLabel} from '../../../shared/helpers/format';
import {MY_ACTIVITY, MY_LOGIN_HISTORY, MY_SECURITY_EVENTS} from '../../../store/entities/account/account.graphql';

interface Login { id: string; loggedInAt: string; ipAddress: string; browser: string; os: string; device: string; provider: string; isNewDevice: boolean; label: string; }
interface SecurityEvent { uid: string; eventType: string; status: string; ipAddress: string; errorMessage: string; createdAt: string; }
interface Change { uid: string; action: string; entity: string; modelName: string; objectRepr: string; createdAt: string; ipAddress: string; }

type View = 'logins' | 'security' | 'changes';

/** The signed-in person's own sign-ins, security events and changes (backend deep link /admin/profile/activity). */
@Component({
  selector: 'pcw-activity-page',
  standalone: true,
  imports: [DataTableComponent, TabsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card stack">
      <pcw-tabs label="Activity" [options]="views" [active]="view()" (activeChange)="view.set($any($event))"/>
      @switch (view()) {
        @case ('logins') {
          <ea-data-table label="Sign-ins" [columns]="loginColumns" [rows]="loginRows()" [loading]="logins.loading()" [error]="logins.error()"
            [total]="logins.total()" [page]="logins.page()" [pageSize]="logins.size()" (pageChange)="logins.setPage($event)" (retry)="logins.reload()"
            emptyTitle="No sign-ins yet"/>
        }
        @case ('security') {
          <ea-data-table label="Security events" [columns]="eventColumns" [rows]="eventRows()" [loading]="events.loading()" [error]="events.error()"
            [total]="events.total()" [page]="events.page()" [pageSize]="events.size()" (pageChange)="events.setPage($event)" (retry)="events.reload()"
            emptyTitle="No security events"/>
        }
        @case ('changes') {
          <ea-data-table label="Changes" [columns]="changeColumns" [rows]="changeRows()" [loading]="changes.loading()" [error]="changes.error()"
            [total]="changes.total()" [page]="changes.page()" [pageSize]="changes.size()" (pageChange)="changes.setPage($event)" (retry)="changes.reload()"
            emptyTitle="No changes recorded"/>
        }
      }
    </section>
  `,
  styles: [ADMIN_STYLES],
})
export class ActivityPage {
  private readonly api = inject(ApiService);
  protected readonly view = signal<View>('logins');
  protected readonly views: TabOption[] = [{key: 'logins', label: 'Sign-ins'}, {key: 'security', label: 'Security events'}, {key: 'changes', label: 'Changes'}];

  protected readonly logins = pagedList(request => this.api.page<Login>(MY_LOGIN_HISTORY, request), {size: 10});
  protected readonly events = pagedList(request => this.api.page<SecurityEvent>(MY_SECURITY_EVENTS, request), {size: 10});
  protected readonly changes = pagedList(request => this.api.page<Change>(MY_ACTIVITY, request), {size: 10});

  protected readonly loginColumns: DataColumn[] = [
    {key: 'when', label: 'When'}, {key: 'device', label: 'Device'}, {key: 'ip', label: 'IP address'}, {key: 'flag', label: '', type: 'chip'},
  ];
  protected readonly loginRows = computed(() => this.logins.rows().map(row => ({
    uid: row.id, when: dateTime(row.loggedInAt), ip: row.ipAddress || '—',
    device: {text: row.label || [row.browser, row.os].filter(Boolean).join(' on ') || 'Unknown device', sub: row.provider || undefined},
    flag: row.isNewDevice ? {label: 'New device', tone: 'amber'} : null,
  })));

  protected readonly eventColumns: DataColumn[] = [
    {key: 'when', label: 'When'}, {key: 'event', label: 'Event'}, {key: 'status', label: 'Result', type: 'chip'}, {key: 'ip', label: 'IP address'},
  ];
  protected readonly eventRows = computed(() => this.events.rows().map(row => ({
    uid: row.uid, when: dateTime(row.createdAt), event: {text: enumLabel(row.eventType), sub: row.errorMessage || undefined},
    status: {label: enumLabel(row.status), tone: /fail|denied|block/i.test(row.status) ? 'rose' : 'green'}, ip: row.ipAddress || '—',
  })));

  protected readonly changeColumns: DataColumn[] = [
    {key: 'when', label: 'When'}, {key: 'action', label: 'Action'}, {key: 'record', label: 'Record'},
  ];
  protected readonly changeRows = computed(() => this.changes.rows().map(row => ({
    uid: row.uid, when: dateTime(row.createdAt), action: enumLabel(row.action),
    record: {text: row.objectRepr || '—', sub: enumLabel(row.modelName || row.entity)},
  })));
}
