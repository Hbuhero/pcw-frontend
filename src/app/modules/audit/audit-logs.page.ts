import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, DataColumn, DataTableComponent, DrawerComponent, InputComponent, SearchFieldComponent, SelectComponent, SelectOption,
} from '../../shared/ui';
import {ApiService, errorMessage} from '../../services/api.service';
import {AccessService} from '../../services/access.service';
import {NotificationService} from '../../services/notification.service';
import {ADMIN_STYLES} from '../../shared/components/admin/admin.styles';
import {pagedList} from '../../shared/components/admin/paged-list';
import {ChangesComponent} from '../../shared/components/admin/changes.component';
import {RecordHistoryComponent} from '../../shared/components/admin/record-history.component';
import {dateTime, saveBase64} from '../../shared/helpers/format';
import {AUDIT_LOGS_PAGE, AUDITED_ENTITIES, EXPORT_AUDIT_LOGS} from '../../store/entities/audit/audit.graphql';
import {dayRange} from '../../shared/helpers/date-range';

interface AuditLog {
  uid: string; actorUid: string | null; actorEmail: string; actorName: string; action: string; entity: string; appLabel: string; modelName: string;
  objectUid: string | null; objectRepr: string; changes: unknown; requestId: string; ipAddress: string | null; userAgent: string; createdAt: string;
}

const ACTIONS = ['Created', 'Updated', 'SoftDeleted', 'Restored', 'Deactivated', 'Activated', 'Deleted'];

/** The system-wide change trail (getAuditLogsPageable), with each entry's field diff and the record's full history. */
@Component({
  selector: 'pcw-audit-logs-page',
  standalone: true,
  imports: [FormsModule, ButtonComponent, DataTableComponent, DrawerComponent, InputComponent, SearchFieldComponent, SelectComponent,
    ChangesComponent, RecordHistoryComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card stack">
      <div class="toolbar">
        <ea-search-field class="grow" label="Search" placeholder="Record, person or request id" width="100%" [ngModel]="logs.search()" (ngModelChange)="logs.setSearch($event)"/>
        <ea-select label="Record type" placeholder="Any" [searchable]="true" [options]="entityOptions()" [ngModel]="entity()" (ngModelChange)="set(entity, $event)"/>
        <ea-select label="Action" placeholder="Any" [options]="actionOptions" [ngModel]="action()" (ngModelChange)="set(action, $event)"/>
        <ea-input label="From" type="date" [ngModel]="from()" (ngModelChange)="set(from, $event)"/>
        <ea-input label="To" type="date" [ngModel]="to()" (ngModelChange)="set(to, $event)"/>
      </div>
      @if (access.can('can_export_audit_logs')) {
        <div class="actions">
          <ea-select label="Export as" [options]="formats" [(ngModel)]="format"/>
          <ea-button variant="secondary" size="md" icon="download" [busy]="exporting()" (pressed)="export()">Export</ea-button>
        </div>
      }
      <ea-data-table label="Change log" [columns]="columns" [rows]="rows()" [clickable]="true" (rowClick)="selected.set($any($event).log)"
        [loading]="logs.loading()" [error]="logs.error()" (retry)="logs.reload()"
        [total]="logs.total()" [page]="logs.page()" [pageSize]="logs.size()" (pageChange)="logs.setPage($event)"
        [pageSizeOptions]="[20, 50, 100]" (pageSizeChange)="logs.setSize($event)" emptyTitle="Nothing matches these filters"/>
    </section>

    <ea-drawer [open]="!!selected()" [title]="selected()?.objectRepr || 'Change'" [sub]="selected() ? selected()!.action + ' · ' + dateTime(selected()!.createdAt) : null"
               [width]="560" (close)="selected.set(null)">
      @if (selected(); as log) {
        <div class="stack">
          <dl class="facts">
            <dt>By</dt><dd>{{ log.actorName || log.actorEmail || 'The system' }}@if (log.actorName && log.actorEmail) { ({{ log.actorEmail }}) }</dd>
            <dt>Record</dt><dd>{{ log.entity }}@if (log.objectUid) { · <span class="mono">{{ log.objectUid }}</span> }</dd>
            <dt>From</dt><dd>{{ log.ipAddress || '—' }}</dd>
            <dt>Request</dt><dd class="mono">{{ log.requestId || '—' }}</dd>
          </dl>
          <h3>What changed</h3>
          <pcw-changes [changes]="$any(log.changes)"/>
          @if (log.objectUid) {
            <h3>Everything that happened to this record</h3>
            <pcw-record-history [entity]="log.entity" [objectUid]="log.objectUid"/>
          }
        </div>
      }
    </ea-drawer>
  `,
  styles: [ADMIN_STYLES, `h3 { margin:8px 0 0; font-size:15px; font-weight:600; } .actions { align-items:flex-end; }`],
})
export class AuditLogsPage {
  protected readonly access = inject(AccessService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);
  protected readonly dateTime = dateTime;

  protected readonly entity = signal<string | null>(null); protected readonly action = signal<string | null>(null);
  protected readonly from = signal(''); protected readonly to = signal('');
  private readonly filtering = computed(() => ({
    ...(this.entity() ? {entity: this.entity()} : {}), ...(this.action() ? {action: this.action()} : {}), ...dayRange(this.from(), this.to()),
  }));
  protected readonly logs = pagedList(request => this.api.page<AuditLog>(AUDIT_LOGS_PAGE, request, {filtering: {...this.filtering(), search: request.search}}), {size: 20});

  protected readonly entityOptions = signal<SelectOption<string | null>[]>([]);
  protected readonly actionOptions: SelectOption<string | null>[] = [{value: null, label: 'Any'}, ...ACTIONS.map(a => ({value: a, label: a.replace(/([a-z])([A-Z])/g, '$1 $2')}))];
  protected readonly formats: SelectOption<string>[] = [{value: 'EXCEL', label: 'Excel'}, {value: 'CSV', label: 'CSV'}, {value: 'PDF', label: 'PDF'}];
  protected readonly format = signal('EXCEL'); protected readonly exporting = signal(false);
  protected readonly selected = signal<AuditLog | null>(null);

  protected readonly columns: DataColumn[] = [
    {key: 'when', label: 'When'}, {key: 'who', label: 'By'}, {key: 'action', label: 'Action'}, {key: 'record', label: 'Record', flex: 2},
  ];
  protected readonly rows = computed(() => this.logs.rows().map(log => ({
    uid: log.uid, log, when: dateTime(log.createdAt), who: {text: log.actorName || log.actorEmail || 'The system', sub: log.ipAddress || undefined},
    action: log.action, record: {text: log.objectRepr || '—', sub: log.entity},
  })));

  constructor() {
    this.api.raw<string[]>(AUDITED_ENTITIES).then(list => this.entityOptions.set([{value: null, label: 'Any'}, ...(list ?? []).map(e => ({value: e, label: e}))]),
      () => undefined);
  }

  protected set(target: {set(value: never): void}, value: unknown): void { target.set(value as never); void this.logs.refresh(); }

  protected async export(): Promise<void> {
    this.exporting.set(true);
    try {
      const file = await this.api.one<{fileName: string; mimeType: string; contentBase64: string}>(EXPORT_AUDIT_LOGS, {format: this.format(), filtering: this.filtering()});
      saveBase64(file.contentBase64, file.fileName, file.mimeType);
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.exporting.set(false); }
  }
}
