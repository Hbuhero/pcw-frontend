import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import {MatInputModule} from '@angular/material/input';
import {MatSelectModule} from '@angular/material/select';
import {DataTableComponent} from '../../../shared/components/data-table/data-table.component';
import {DataColumn} from '../../../shared/components/data-table/data-table.model';
import {SearchFieldComponent} from '../../../shared/components/search-field/search-field.component';
import {SelectOption} from '../../../shared/interfaces/data.interfaces';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {DialogService} from '../../../services/dialog.service';
import {NotificationService} from '../../../services/notification.service';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {dateTime} from '../../../shared/helpers/format';
import {dayRange} from '../../../shared/helpers/date-range';
import {ENDPOINT_LOGS_PAGE, SEND_ERROR_REPORT_NOW} from '../../../store/entities/audit/audit.graphql';
import {EndpointErrorDetailData, EndpointLog} from './endpoint-log.model';
import {EndpointErrorDetailComponent} from './endpoint-error-detail/endpoint-error-detail.component';
import {ReportRecipientsComponent} from './report-recipients/report-recipients.component';

/**
 * Unexpected server errors (getEndpointLogsPageable): what failed, for whom, and the traceback.
 * People with can_manage_endpoint_logs resolve them (one, or every error like it), reopen them,
 * and choose who gets the daily error report. The backend links here as
 * /admin/system-configuration/audit-logs.
 */
@Component({
  selector: 'pcw-endpoint-errors-page',
  standalone: true,
  imports: [MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, DataTableComponent, SearchFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './endpoint-errors.component.html',
  styleUrl: './endpoint-errors.component.scss',
})
export class EndpointErrorsComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);
  private readonly dialog = inject(DialogService);
  protected readonly canManage = inject(AccessService).can('can_manage_endpoint_logs');
  protected readonly operation = signal(''); protected readonly state = signal<'open' | 'resolved' | 'all'>('open');
  protected readonly kind = signal<string | null>(null); protected readonly from = signal(''); protected readonly to = signal('');
  protected readonly sending = signal(false);
  protected readonly stateOptions: SelectOption<string>[] = [{value: 'open', label: 'Open'}, {value: 'resolved', label: 'Resolved'}, {value: 'all', label: 'All'}];
  protected readonly kindOptions: SelectOption<string | null>[] = [{value: null, label: 'Any'}, {value: 'Query', label: 'Query'}, {value: 'Mutation', label: 'Mutation'}, {value: 'Rest', label: 'REST'}];
  protected readonly logs = pagedList(request => this.api.page<EndpointLog>(ENDPOINT_LOGS_PAGE, request, {filtering: {
    ...(this.state() === 'all' ? {} : {isResolved: this.state() === 'resolved'}), ...(this.kind() ? {kind: this.kind()} : {}),
    ...(this.operation().trim() ? {operation: this.operation().trim()} : {}), ...dayRange(this.from(), this.to()),
  }}), {size: 20});
  protected readonly columns: DataColumn[] = [
    {key: 'when', label: 'When'}, {key: 'what', label: 'Error'}, {key: 'who', label: 'Signed in as'}, {key: 'state', label: 'State', type: 'chip'},
  ];
  protected readonly rows = computed(() => this.logs.rows().map(log => ({
    uid: log.uid, log, when: dateTime(log.createdAt),
    what: {text: `${log.errorType || 'Error'}: ${log.errorMessage || ''}`.slice(0, 140), sub: log.operationName || `${log.method} ${log.path}`},
    who: log.userEmail || '—', state: log.isResolved ? {label: 'Resolved', tone: 'green'} : {label: 'Open', tone: 'rose'},
  })));

  private timer: ReturnType<typeof setTimeout> | null = null;
  protected setOperation(value: string): void {
    this.operation.set(value); if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.logs.refresh(), 300);
  }
  protected set(target: {set(value: never): void}, value: unknown): void { target.set(value as never); void this.logs.refresh(); }

  protected async open(log: EndpointLog): Promise<void> {
    const changed = await this.dialog.sheet<boolean, EndpointErrorDetailData>({
      component: EndpointErrorDetailComponent, data: {log, canManage: this.canManage}, width: '640px',
    });
    if (changed) void this.logs.reload();
  }

  protected openRecipients(): void {
    this.dialog.openModal({component: ReportRecipientsComponent, width: '560px'});
  }

  protected async sendReport(): Promise<void> {
    this.sending.set(true);
    try {
      const {data, message} = await this.api.run<{errors: number; unresolved: number; recipients: number; sent: boolean}>(SEND_ERROR_REPORT_NOW);
      this.toast.successSnackbar(data?.sent ? `Report sent to ${data.recipients} ${data.recipients === 1 ? 'person' : 'people'}.` : message);
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.sending.set(false); }
  }
}
