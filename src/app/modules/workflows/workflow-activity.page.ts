import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  CheckboxComponent, DataColumn, DataTableComponent, InputComponent, SelectComponent, SelectOption, TabOption, TabsComponent,
} from '../../shared/ui';
import {ApiService} from '../../services/api.service';
import {AccessService} from '../../services/access.service';
import {ADMIN_STYLES} from '../../shared/components/admin/admin.styles';
import {pagedList} from '../../shared/components/admin/paged-list';
import {dayRange} from '../../shared/helpers/date-range';
import {dateTime} from '../../shared/helpers/format';
import {WORKFLOW_EVENTS_PAGE, WORKFLOW_ITEMS_PAGE, WORKFLOWS_PAGE} from '../../store/entities/workflow/workflow.graphql';
import {ACTION_LABELS, ITEM_TONES, ItemStatus, Workflow, WorkflowAction, WorkflowEvent, WorkflowItem} from '../../shared/domain/workflow';

/** What is moving through the workflows: records waiting or overdue, and every action taken. */
@Component({
  selector: 'pcw-workflow-activity-page',
  standalone: true,
  imports: [FormsModule, CheckboxComponent, DataTableComponent, InputComponent, SelectComponent, TabsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card stack">
      <pcw-tabs label="Workflow activity" [options]="views" [active]="view()" (activeChange)="switchView($any($event))"/>
      <div class="toolbar">
        @if (workflowOptions().length > 1) {
          <ea-select label="Workflow" placeholder="Any" [searchable]="true" [options]="workflowOptions()" [ngModel]="workflowUid()" (ngModelChange)="set(workflowUid, $event)"/>
        }
        @if (view() === 'items') {
          <ea-select label="State" placeholder="Any" [options]="statusOptions" [ngModel]="status()" (ngModelChange)="set(status, $event)"/>
          <ea-checkbox label="Overdue only" [ngModel]="overdue()" (ngModelChange)="set(overdue, $event)"/>
        } @else {
          <ea-select label="Action" placeholder="Any" [options]="actionOptions" [ngModel]="action()" (ngModelChange)="set(action, $event)"/>
          <ea-input label="From" type="date" [ngModel]="from()" (ngModelChange)="set(from, $event)"/>
          <ea-input label="To" type="date" [ngModel]="to()" (ngModelChange)="set(to, $event)"/>
        }
      </div>
      @if (view() === 'items') {
        <ea-data-table label="Records in workflows" [columns]="itemColumns" [rows]="itemRows()" [loading]="items.loading()" [error]="items.error()" (retry)="items.reload()"
          [total]="items.total()" [page]="items.page()" [pageSize]="items.size()" (pageChange)="items.setPage($event)" emptyTitle="Nothing matches"/>
      } @else {
        <ea-data-table label="Workflow history" [columns]="eventColumns" [rows]="eventRows()" [loading]="events.loading()" [error]="events.error()" (retry)="events.reload()"
          [total]="events.total()" [page]="events.page()" [pageSize]="events.size()" (pageChange)="events.setPage($event)" emptyTitle="Nothing matches"/>
      }
    </section>
  `,
  styles: [ADMIN_STYLES, `.toolbar ea-checkbox { align-self:center; }`],
})
export class WorkflowActivityPage {
  private readonly api = inject(ApiService);
  private readonly access = inject(AccessService);

  protected readonly view = signal<'items' | 'events'>('items');
  protected readonly views: TabOption[] = [{key: 'items', label: 'Records'}, {key: 'events', label: 'History'}];
  protected readonly workflowUid = signal<string | null>(null);
  protected readonly status = signal<ItemStatus | null>('IN_PROGRESS');
  protected readonly overdue = signal(false);
  protected readonly action = signal<WorkflowAction | null>(null);
  protected readonly from = signal(''); protected readonly to = signal('');

  protected readonly items = pagedList(request => this.api.page<WorkflowItem>(WORKFLOW_ITEMS_PAGE, request, {filtering: {
    ...(this.workflowUid() ? {workflowUid: this.workflowUid()} : {}), ...(this.status() ? {status: this.status()} : {}), ...(this.overdue() ? {overdue: true} : {}),
  }}), {size: 20});
  protected readonly events = pagedList(request => this.api.page<WorkflowEvent>(WORKFLOW_EVENTS_PAGE, request, {filtering: {
    ...(this.workflowUid() ? {workflowUid: this.workflowUid()} : {}), ...(this.action() ? {action: this.action()} : {}), ...dayRange(this.from(), this.to()),
  }}), {size: 20, immediate: false});

  protected readonly workflows = signal<Workflow[]>([]);
  protected readonly workflowOptions = computed<SelectOption<string | null>[]>(() =>
    this.workflows().length ? [{value: null, label: 'Any'}, ...this.workflows().map(w => ({value: w.uid, label: w.name}))] : []);
  protected readonly statusOptions: SelectOption<ItemStatus | null>[] = [{value: null, label: 'Any'},
    ...(Object.keys(ITEM_TONES) as ItemStatus[]).map(s => ({value: s, label: ITEM_TONES[s].label}))];
  protected readonly actionOptions: SelectOption<WorkflowAction | null>[] = [{value: null, label: 'Any'},
    ...(Object.keys(ACTION_LABELS) as WorkflowAction[]).map(a => ({value: a, label: ACTION_LABELS[a]}))];

  protected readonly itemColumns: DataColumn[] = [
    {key: 'record', label: 'Record', flex: 2}, {key: 'workflow', label: 'Workflow', flex: 2}, {key: 'step', label: 'Now at'}, {key: 'due', label: 'Due'},
    {key: 'status', label: 'State', type: 'chip'},
  ];
  protected readonly itemRows = computed(() => this.items.rows().map(i => ({
    uid: i.uid, record: {text: i.entityType, sub: i.entityUid}, workflow: {text: i.workflowName, sub: `started ${dateTime(i.createdAt)}`},
    step: i.currentStepName || '—', due: i.dueAt ? {text: dateTime(i.dueAt), color: i.isOverdue ? 'var(--color-danger)' : undefined} : '—',
    status: i.isOverdue && i.status === 'IN_PROGRESS' ? {label: 'Overdue', tone: 'rose'} : ITEM_TONES[i.status],
  })));
  protected readonly eventColumns: DataColumn[] = [
    {key: 'when', label: 'When'}, {key: 'who', label: 'By'}, {key: 'action', label: 'Action', flex: 2}, {key: 'comment', label: 'Comment', flex: 2},
  ];
  protected readonly eventRows = computed(() => this.events.rows().map(e => ({
    uid: e.uid, when: dateTime(e.createdAt), who: {text: e.actorName || 'The system', sub: e.roleName || undefined},
    action: {text: ACTION_LABELS[e.action] ?? e.action, sub: `${e.fromStepName || 'Start'} → ${e.toStepName || 'finished'}`}, comment: e.comment || '—',
  })));

  constructor() {
    if (this.access.can('can_view_workflows')) {
      this.api.page<Workflow>(WORKFLOWS_PAGE, {size: 200, sortBy: 'name', sortDirection: 'ASC'}).then(page => this.workflows.set(page.items), () => undefined);
    }
  }

  private eventsLoaded = false;
  protected switchView(view: 'items' | 'events'): void {
    this.view.set(view);
    if (view === 'events' && !this.eventsLoaded) { this.eventsLoaded = true; void this.events.reload(); }
  }
  protected set(target: {set(value: never): void}, value: unknown): void {
    target.set(value as never);
    void this.items.refresh(); if (this.eventsLoaded) void this.events.refresh();
  }
}
