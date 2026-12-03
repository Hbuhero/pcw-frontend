import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, ChipGroupComponent, ChoiceOption, DataColumn, DataTableComponent, DialogComponent, DrawerComponent, InputComponent,
  ModalHeaderComponent, SearchFieldComponent, SelectComponent, SelectOption, StatusChipComponent, TextareaComponent,
} from '../../shared/ui';
import {ApiService, errorMessage} from '../../services/api.service';
import {AccessService} from '../../services/access.service';
import {NotificationService} from '../../services/notification.service';
import {ADMIN_STYLES} from '../../shared/components/admin/admin.styles';
import {pagedList} from '../../shared/components/admin/paged-list';
import {dateTime} from '../../shared/helpers/format';
import {
  ENDPOINT_LOGS_PAGE, ERROR_REPORT_RECIPIENTS, REOPEN_ENDPOINT_ERROR, RESOLVE_ENDPOINT_ERROR, RESOLVE_SIMILAR_ENDPOINT_ERRORS, SEND_ERROR_REPORT_NOW,
  SET_ERROR_REPORT_RECIPIENTS,
} from '../../store/entities/audit/audit.graphql';
import {USERS_PAGE} from '../../store/entities/user-management/users.graphql';
import {dayRange} from '../../shared/helpers/date-range';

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
  template: `
    <section class="card stack">
      <div class="toolbar">
        <ea-search-field class="grow" label="Operation" placeholder="e.g. createUpdateRental" width="100%" [ngModel]="operation()" (ngModelChange)="setOperation($event)"/>
        <ea-select label="State" [options]="stateOptions" [ngModel]="state()" (ngModelChange)="set(state, $event)"/>
        <ea-select label="Kind" placeholder="Any" [options]="kindOptions" [ngModel]="kind()" (ngModelChange)="set(kind, $event)"/>
        <ea-input label="From" type="date" [ngModel]="from()" (ngModelChange)="set(from, $event)"/>
        <ea-input label="To" type="date" [ngModel]="to()" (ngModelChange)="set(to, $event)"/>
      </div>
      @if (canManage) {
        <div class="actions">
          <ea-button variant="secondary" size="md" icon="users" (pressed)="openRecipients()">Report recipients</ea-button>
          <ea-button variant="secondary" size="md" icon="send" [busy]="busy() === 'report'" (pressed)="sendReport()">Send the report now</ea-button>
        </div>
      }
      <ea-data-table label="Errors" [columns]="columns" [rows]="rows()" [clickable]="true" (rowClick)="open($any($event).log)"
        [loading]="logs.loading()" [error]="logs.error()" (retry)="logs.reload()"
        [total]="logs.total()" [page]="logs.page()" [pageSize]="logs.size()" (pageChange)="logs.setPage($event)"
        emptyTitle="No errors here" emptyBody="Nothing has failed with these filters."/>
    </section>

    <ea-drawer [open]="!!selected()" [title]="selected()?.errorType || 'Error'" [sub]="selected()?.operationName || selected()?.path || null" [width]="640" (close)="selected.set(null)">
      @if (selected(); as log) {
        <div class="stack">
          <ea-status-chip [tone]="log.isResolved ? 'green' : 'rose'">{{ log.isResolved ? 'Resolved' : 'Open' }}</ea-status-chip>
          <p class="message">{{ log.errorMessage || 'No message.' }}</p>
          <dl class="facts">
            <dt>When</dt><dd>{{ dateTime(log.createdAt) }}</dd>
            <dt>Request</dt><dd>{{ log.method }} {{ log.path }} → {{ log.statusCode }} · {{ log.durationMs }} ms</dd>
            <dt>Request id</dt><dd class="mono">{{ log.requestId }}</dd>
            <dt>Signed in as</dt><dd>{{ log.userEmail || 'Nobody' }}</dd>
            @if (log.isResolved) {
              <dt>Resolved</dt><dd>{{ dateTime(log.resolvedAt) }}@if (log.resolvedByName) { by {{ log.resolvedByName }} }@if (log.resolutionNote) { — {{ log.resolutionNote }} }</dd>
            }
          </dl>
          @if (log.traceback) { <h3>Traceback</h3><pre class="code">{{ log.traceback }}</pre> }
          @if (variables(log)) { <h3>Variables</h3><pre class="code">{{ variables(log) }}</pre> }
        </div>
      }
      @if (canManage && selected(); as log) {
        <div footer class="stack">
          @if (!log.isResolved) {
            <ea-textarea label="Resolution note" placeholder="What fixed it, or why it can be ignored" [rows]="2" [(ngModel)]="note"/>
            <div class="actions">
              <ea-button variant="secondary" size="md" [busy]="busy() === 'similar'" [disabled]="!!busy()" (pressed)="resolve(log, true)">Resolve all like this</ea-button>
              <ea-button size="md" [busy]="busy() === 'resolve'" [disabled]="!!busy()" (pressed)="resolve(log, false)">Resolve</ea-button>
            </div>
          } @else {
            <div class="actions"><ea-button variant="secondary" size="md" icon="undo" [busy]="busy() === 'reopen'" (pressed)="reopen(log)">Reopen</ea-button></div>
          }
        </div>
      }
    </ea-drawer>

    <ea-dialog [open]="recipientsOpen()" [width]="560" ariaLabel="Error report recipients" (close)="recipientsOpen.set(false)">
      <ea-modal-header title="Daily error report" sub="Who receives the summary of new and unresolved errors." (close)="recipientsOpen.set(false)"/>
      <div class="dialog-body">
        <ea-search-field label="Find people" placeholder="Name or email" width="100%" [ngModel]="peopleSearch()" (ngModelChange)="searchPeople($event)"/>
        <ea-chip-group [multiple]="true" [options]="peopleChips()" [ngModel]="recipientUids()" (ngModelChange)="recipientUids.set($event)"/>
        <div class="actions">
          <ea-button variant="secondary" size="md" (pressed)="recipientsOpen.set(false)">Cancel</ea-button>
          <ea-button size="md" [busy]="busy() === 'recipients'" (pressed)="saveRecipients()">Save recipients</ea-button>
        </div>
      </div>
    </ea-dialog>
  `,
  styles: [ADMIN_STYLES, `
    h3 { margin:8px 0 0; font-size:15px; font-weight:600; } .message { margin:0; font-weight:500; overflow-wrap:anywhere; }
    .dialog-body { display:grid; gap:16px; padding:0 24px 24px; max-height:70vh; overflow:auto; }
  `],
})
export class EndpointErrorsPage {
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
