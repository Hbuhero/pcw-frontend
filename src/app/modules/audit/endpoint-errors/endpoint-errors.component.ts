import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, ChipGroupComponent, ChoiceOption, DataColumn, DataTableComponent, DialogComponent, DrawerComponent, InputComponent,
  ModalHeaderComponent, SearchFieldComponent, SelectComponent, SelectOption, StatusChipComponent, TextareaComponent,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {dateTime} from '../../../shared/helpers/format';
import {
  ENDPOINT_LOGS_PAGE, ERROR_REPORT_RECIPIENTS, REOPEN_ENDPOINT_ERROR, RESOLVE_ENDPOINT_ERROR, RESOLVE_SIMILAR_ENDPOINT_ERRORS, SEND_ERROR_REPORT_NOW,
  SET_ERROR_REPORT_RECIPIENTS,
} from '../../../store/entities/audit/audit.graphql';
import {USERS_PAGE} from '../../../store/entities/user-management/users.graphql';
import {dayRange} from '../../../shared/helpers/date-range';

interface EndpointLog {
  uid: string; requestId: string; kind: string; operationName: string; method: string; path: string; userEmail: string; statusCode: number;
  level: string; durationMs: number; errorType: string; errorMessage: string; traceback: string; variables: unknown; isResolved: boolean;
  resolvedAt: string | null; resolutionNote: string; createdAt: string; resolvedByName: string | null;
}
interface Recipient { uid: string; userUid: string; userName: string; userEmail: string; }

/**
 * Unexpected server errors (getEndpointLogsPageable): what failed, for whom, and the traceback.
 * People with can_manage_endpoint_logs resolve them (one, or every error like it), reopen them,
 * and choose who gets the daily error report. The backend links here as
 * /admin/system-configuration/audit-logs.
 */
@Component({
  selector: 'pcw-endpoint-errors-page',
  standalone: true,
  imports: [FormsModule, ButtonComponent, ChipGroupComponent, DataTableComponent, DialogComponent, DrawerComponent, InputComponent, ModalHeaderComponent,
    SearchFieldComponent, SelectComponent, StatusChipComponent, TextareaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './endpoint-errors.component.html',
  styleUrl: './endpoint-errors.component.scss',
})
export class EndpointErrorsComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);
  protected readonly canManage = inject(AccessService).can('can_manage_endpoint_logs');
  protected readonly dateTime = dateTime;

  protected readonly operation = signal(''); protected readonly state = signal<'open' | 'resolved' | 'all'>('open');
  protected readonly kind = signal<string | null>(null); protected readonly from = signal(''); protected readonly to = signal('');
  protected readonly stateOptions: SelectOption<string>[] = [{value: 'open', label: 'Open'}, {value: 'resolved', label: 'Resolved'}, {value: 'all', label: 'All'}];
  protected readonly kindOptions: SelectOption<string | null>[] = [{value: null, label: 'Any'}, {value: 'Query', label: 'Query'}, {value: 'Mutation', label: 'Mutation'}, {value: 'Rest', label: 'REST'}];

  protected readonly logs = pagedList(request => this.api.page<EndpointLog>(ENDPOINT_LOGS_PAGE, request, {filtering: {
    ...(this.state() === 'all' ? {} : {isResolved: this.state() === 'resolved'}), ...(this.kind() ? {kind: this.kind()} : {}),
    ...(this.operation().trim() ? {operation: this.operation().trim()} : {}), ...dayRange(this.from(), this.to()),
  }}), {size: 20});
  protected readonly columns: DataColumn[] = [
    {key: 'when', label: 'When'}, {key: 'what', label: 'Error', flex: 3}, {key: 'who', label: 'Signed in as'}, {key: 'state', label: 'State', type: 'chip'},
  ];
  protected readonly rows = computed(() => this.logs.rows().map(log => ({
    uid: log.uid, log, when: dateTime(log.createdAt),
    what: {text: `${log.errorType || 'Error'}: ${log.errorMessage || ''}`.slice(0, 140), sub: log.operationName || `${log.method} ${log.path}`},
    who: log.userEmail || '—', state: log.isResolved ? {label: 'Resolved', tone: 'green'} : {label: 'Open', tone: 'rose'},
  })));

  protected readonly selected = signal<EndpointLog | null>(null);
  protected readonly note = signal(''); protected readonly busy = signal<string | null>(null);
  protected readonly recipientsOpen = signal(false); protected readonly recipientUids = signal<string[]>([]);
  protected readonly peopleSearch = signal(''); private readonly people = signal<Array<{uid: string; label: string}>>([]);
  private readonly recipients = signal<Recipient[]>([]);
  protected readonly peopleChips = computed<ChoiceOption<string>[]>(() => {
    const chips = new Map<string, string>();
    this.recipients().forEach(r => chips.set(r.userUid, r.userName || r.userEmail));
    this.people().forEach(p => chips.set(p.uid, p.label));
    return [...chips].map(([value, label]) => ({value, label}));
  });

  protected variables(log: EndpointLog): string {
    const value = log.variables;
    if (!value || (typeof value === 'object' && !Object.keys(value as object).length)) return '';
    return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  }

  private timer: ReturnType<typeof setTimeout> | null = null;
  protected setOperation(value: string): void {
    this.operation.set(value); if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.logs.refresh(), 300);
  }
  protected set(target: {set(value: never): void}, value: unknown): void { target.set(value as never); void this.logs.refresh(); }
  protected open(log: EndpointLog): void { this.note.set(''); this.selected.set(log); }

  protected async resolve(log: EndpointLog, similar: boolean): Promise<void> {
    this.busy.set(similar ? 'similar' : 'resolve');
    try {
      const {message} = await this.api.run(similar ? RESOLVE_SIMILAR_ENDPOINT_ERRORS : RESOLVE_ENDPOINT_ERROR, {uid: log.uid, note: this.note().trim() || null});
      this.toast.successSnackbar(message); this.selected.set(null); void this.logs.reload();
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }

  protected async reopen(log: EndpointLog): Promise<void> {
    this.busy.set('reopen');
    try {
      const {message} = await this.api.run(REOPEN_ENDPOINT_ERROR, {uid: log.uid});
      this.toast.successSnackbar(message); this.selected.set(null); void this.logs.reload();
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }

  protected async sendReport(): Promise<void> {
    this.busy.set('report');
    try {
      const {data, message} = await this.api.run<{errors: number; unresolved: number; recipients: number; sent: boolean}>(SEND_ERROR_REPORT_NOW);
      this.toast.successSnackbar(data?.sent ? `Report sent to ${data.recipients} ${data.recipients === 1 ? 'person' : 'people'}.` : message);
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }

  protected async openRecipients(): Promise<void> {
    this.recipientsOpen.set(true);
    try {
      const list = await this.api.list<Recipient>(ERROR_REPORT_RECIPIENTS);
      this.recipients.set(list); this.recipientUids.set(list.map(r => r.userUid));
      void this.searchPeople('');
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); }
  }

  protected async searchPeople(term: string): Promise<void> {
    this.peopleSearch.set(term);
    try {
      const page = await this.api.page<{uid: string; fullName: string | null; email: string}>(USERS_PAGE, {size: 20},
        {filtering: {isActive: true, ...(term.trim() ? {search: term.trim()} : {})}});
      this.people.set(page.items.map(u => ({uid: u.uid, label: u.fullName || u.email})));
    } catch { /* Without can_view_users only current recipients are listed. */ }
  }

  protected async saveRecipients(): Promise<void> {
    this.busy.set('recipients');
    try {
      const {message} = await this.api.run(SET_ERROR_REPORT_RECIPIENTS, {userUids: this.recipientUids()});
      this.toast.successSnackbar(message); this.recipientsOpen.set(false);
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }
}
