import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatSelectModule} from '@angular/material/select';
import {MatTabsModule} from '@angular/material/tabs';
import {DataTableComponent} from '../../../shared/components/data-table/data-table.component';
import {DataColumn} from '../../../shared/components/data-table/data-table.model';
import {SelectOption} from '../../../shared/interfaces/data.interfaces';
import {ApiService} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {dayRange} from '../../../shared/helpers/date-range';
import {dateTime} from '../../../shared/helpers/format';
import {WORKFLOW_EVENTS_PAGE, WORKFLOW_ITEMS_PAGE, WORKFLOWS_PAGE} from '../../../store/entities/workflow/workflow.graphql';
import {ACTION_LABELS, ITEM_TONES, ItemStatus, Workflow, WorkflowAction, WorkflowEvent, WorkflowItem} from '../../../shared/domain/workflow';

/** What is moving through the workflows: records waiting or overdue, and every action taken. */
@Component({
  selector: 'pcw-workflow-activity-page',
  standalone: true,
  imports: [MatCheckboxModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatTabsModule, DataTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './workflow-activity.component.html',
  styleUrl: './workflow-activity.component.scss',
})
export class WorkflowActivityComponent {
  private readonly api = inject(ApiService);
  private readonly access = inject(AccessService);

  protected readonly view = signal<'items' | 'events'>('items');
  protected readonly views: {key: 'items' | 'events'; label: string}[] = [{key: 'items', label: 'Records'}, {key: 'events', label: 'History'}];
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
    {key: 'record', label: 'Record'}, {key: 'workflow', label: 'Workflow'}, {key: 'step', label: 'Now at'}, {key: 'due', label: 'Due'},
    {key: 'status', label: 'State', type: 'chip'},
  ];
  protected readonly itemRows = computed(() => this.items.rows().map(i => ({
    uid: i.uid, record: {text: i.entityType, sub: i.entityUid}, workflow: {text: i.workflowName, sub: `started ${dateTime(i.createdAt)}`},
    step: i.currentStepName || '—', due: i.dueAt ? {text: dateTime(i.dueAt), color: i.isOverdue ? 'var(--color-danger)' : undefined} : '—',
    status: i.isOverdue && i.status === 'IN_PROGRESS' ? {label: 'Overdue', tone: 'rose'} : ITEM_TONES[i.status],
  })));
  protected readonly eventColumns: DataColumn[] = [
    {key: 'when', label: 'When'}, {key: 'who', label: 'By'}, {key: 'action', label: 'Action'}, {key: 'comment', label: 'Comment'},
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
