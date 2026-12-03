import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, DataColumn, DataTableComponent, DrawerComponent, InputComponent, SearchFieldComponent, SelectComponent, SelectOption,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {ChangesComponent} from '../../../shared/components/admin/changes/changes.component';
import {RecordHistoryComponent} from '../../../shared/components/admin/record-history/record-history.component';
import {dateTime, saveBase64} from '../../../shared/helpers/format';
import {AUDIT_LOGS_PAGE, AUDITED_ENTITIES, EXPORT_AUDIT_LOGS} from '../../../store/entities/audit/audit.graphql';
import {dayRange} from '../../../shared/helpers/date-range';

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
  templateUrl: './audit-logs.component.html',
  styleUrl: './audit-logs.component.scss',
})
export class AuditLogsComponent {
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
