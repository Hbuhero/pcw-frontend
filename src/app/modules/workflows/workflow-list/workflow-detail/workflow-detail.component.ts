import {Component, computed, effect, inject, OnInit, signal, untracked} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {Store} from '@ngrx/store';
import {DocumentNode} from 'graphql';
import {SharedModule} from '../../../../shared/shared.module';
import {SelectOption} from '../../../../shared/interfaces/data.interfaces';
import {initializedPageableParameter, SearchDataDtoInput} from '../../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType} from '../../../../shared/interfaces/table.interface';
import {checkDesign, DraftStep, DraftTransition, newStepId, toDraft, toSpec} from '../../../../shared/helpers/workflow.helper';
import {AuthService} from '../../../../services/auth.service';
import {GraphqlService} from '../../../../services/graphql.service';
import {NotificationService} from '../../../../services/notification.service';
import {SettingsService} from '../../../../services/settings.service';
import {AppState} from '../../../../store';
import {StoreItemActions} from '../../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../../store/entities/store-item/store-item.model';
import {selectFilterStoreItem} from '../../../../store/entities/store-item/store-item.selectors';
import {fetchRoles} from '../../../../store/entities/role/role.model';
import {
  ARCHIVE_WORKFLOW, DELETE_WORKFLOW, PUBLISH_WORKFLOW, REVERT_WORKFLOW_TO_DRAFT, SAVE_WORKFLOW_DESIGN, WORKFLOW_ACTION_CATALOG,
  WORKFLOW_DETAIL, WORKFLOW_ITEMS_PAGE,
} from '../../../../store/entities/workflow/workflow.graphql';
import {
  ACTION_LABELS, ActionCatalog, ITEM_TONES, ItemStatus, STATUS_TONES, Workflow, WorkflowAction, WorkflowItemMapFunc, WorkflowRole,
} from '../../../../store/entities/workflow/workflow.model';
import {EditWorkflowDetailsComponent, EditWorkflowDetailsDialogData} from './edit-workflow-details/edit-workflow-details.component';

const ACTIONS = Object.keys(ACTION_LABELS) as WorkflowAction[];

/**
 * One workflow: its details, its state, and the designer for its steps and actions. The workflow is
 * read from the store; a save, publish or details edit replaces it there and the page follows. Unsaved
 * step edits survive any change that isn't the design itself.
 */
@Component({
  selector: 'workflow-detail',
  standalone: true,
  imports: [SharedModule, RouterLink],
  templateUrl: './workflow-detail.component.html',
  styleUrl: './workflow-detail.component.scss',
})
export class WorkflowDetailComponent implements OnInit {
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly graphqlService = inject(GraphqlService);
  private readonly notificationService = inject(NotificationService);
  private readonly settingsService = inject(SettingsService);
  private readonly auth = inject(AuthService);
  private readonly uid = inject(ActivatedRoute).snapshot.paramMap.get('uid') ?? '';

  readonly storeEntity = StoreItemEntity.workflow;
  readonly workflow = toSignal(this.store.select(selectFilterStoreItem(this.storeEntity, {uid: this.uid})), {initialValue: undefined}) as () => Workflow | undefined;
  readonly busy = signal<string | null>(null);
  readonly catalog = signal<ActionCatalog>({});
  readonly roles = signal<WorkflowRole[]>([]);
  readonly draft = signal<DraftStep[]>([]);
  private readonly baseline = signal('[]');

  readonly editable = computed(() => this.workflow()?.status === 'DRAFT' && this.auth.hasPermission('can_manage_workflow_steps'));
  readonly dirty = computed(() => JSON.stringify(toSpec(this.draft())) !== this.baseline());
  readonly problems = computed(() => checkDesign(this.draft(), this.catalog()));
  readonly saveBlocked = computed(() => this.problems().some(p => p.blocksSave));
  readonly publishBlocked = computed(() => this.problems().length > 0);
  readonly generalProblems = computed(() => this.problems().filter(p => p.stepId === null));
  readonly actionOptions: SelectOption<WorkflowAction>[] = ACTIONS.map(a => ({value: a, label: ACTION_LABELS[a]}));

  // records in this workflow: an NCC table filtered to it
  readonly itemQuery = WORKFLOW_ITEMS_PAGE;
  readonly itemEntity = StoreItemEntity.workflowItem;
  readonly itemMapFunction = WorkflowItemMapFunc;
  readonly itemVariables = {workflowUid: this.uid};
  readonly itemSearchDto: SearchDataDtoInput = {pageableParam: {...initializedPageableParameter, sortBy: 'createdAt', sortDirection: 'DESC'}};
  readonly upsertAction = StoreItemActions.upsertStoreItem;
  readonly deleteAction = StoreItemActions.deleteStoreItem;
  readonly itemColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'entityType', title: 'Record'},
    {keyword: 'modStep', title: 'Now At'},
    {keyword: 'dueAt', title: 'Due', type: TableColumnType.date},
    {keyword: 'modStatus', title: 'State', sortableColumn: 'status'},
  ];

  constructor() {
    // A stored workflow replaces the draft when nothing is unsaved, or when it is the design just saved.
    effect(() => {
      const workflow = this.workflow();
      if (!workflow) return;
      untracked(() => {
        this.busy.set(null);
        const saved = JSON.stringify(toSpec(toDraft(workflow.steps ?? [])));
        if (!this.dirty() || saved === JSON.stringify(toSpec(this.draft()))) this.apply(workflow);
      });
    });
  }

  ngOnInit(): void {
    this.store.dispatch(StoreItemActions.getStoreItems({
      query: WORKFLOW_DETAIL, entity: this.storeEntity, filtering: {uid: this.uid}, isNotFiltering: true, useUpsert: true,
    }));
    void this.loadCatalog();
    fetchRoles(this.graphqlService).subscribe(roles => this.mergeRoles(roles));
  }

  private async loadCatalog(): Promise<void> {
    const response: any = await this.graphqlService.query({query: WORKFLOW_ACTION_CATALOG});
    const list: Array<{action: WorkflowAction; endsWorkflowAs: ItemStatus | null}> = response?.data?.getWorkflowActionCatalog?.dataList ?? [];
    this.catalog.set(Object.fromEntries(list.map(a => [a.action, a.endsWorkflowAs])) as ActionCatalog);
  }

  private apply(workflow: Workflow): void {
    const draft = toDraft(workflow.steps ?? []);
    this.draft.set(draft);
    this.baseline.set(JSON.stringify(toSpec(draft)));
    this.mergeRoles((workflow.steps ?? []).flatMap(s => s.transitions.flatMap(t => t.roles)));
  }

  private mergeRoles(more: WorkflowRole[]): void {
    const byUid = new Map(this.roles().map(r => [r.uid, r]));
    more.forEach(r => byUid.set(r.uid, {uid: r.uid, name: r.name}));
    this.roles.set([...byUid.values()].sort((a, b) => a.name.localeCompare(b.name)));
  }

  text(event: Event): string { return (event.target as HTMLInputElement).value; }
  can(permission: string): boolean { return this.auth.hasPermission(permission); }
  tone(w: Workflow): {label: string; tone: string} { return STATUS_TONES[w.status]; }
  label(action: WorkflowAction): string { return ACTION_LABELS[action] ?? action; }
  stepProblems(id: number) { return this.problems().filter(p => p.stepId === id); }
  targetOptions(action: WorkflowAction): SelectOption<number | null>[] {
    const ends = this.catalog()[action];
    return [...(ends ? [{value: null, label: `Finishes: ${ITEM_TONES[ends].label.toLowerCase()}`}] : []),
      ...this.draft().map((s, i) => ({value: s.id, label: `${i + 1}. ${s.name.trim() || 'Unnamed step'}`}))];
  }
  targetName(t: DraftTransition): string {
    if (t.to === null) { const ends = this.catalog()[t.action]; return ends ? `finishes: ${ITEM_TONES[ends].label.toLowerCase()}` : 'finishes'; }
    return this.draft().find(s => s.id === t.to)?.name ?? '—';
  }
  roleNames(t: DraftTransition): string {
    return t.roles.length ? t.roles.map(uid => this.roles().find(r => r.uid === uid)?.name ?? 'a role').join(', ') : 'Anyone who can see the record';
  }

  // ── Editing the draft (immutable updates keep the computed checks honest) ──
  patchStep(id: number, patch: Partial<DraftStep>): void {
    this.draft.update(steps => steps.map(s => s.id === id ? {...s, ...patch} : s));
  }
  patchTransition(id: number, index: number, patch: Partial<DraftTransition>): void {
    this.draft.update(steps => steps.map(s => s.id !== id ? s : {...s, transitions: s.transitions.map((t, i) => i === index ? {...t, ...patch} : t)}));
  }
  addStep(): void {
    this.draft.update(steps => [...steps, {id: newStepId(), name: '', entityStatus: '', slaHours: '', transitions: []}]);
  }
  removeStep(id: number): void {
    // Actions that led to the removed step lose their target and are flagged until re-pointed.
    this.draft.update(steps => steps.filter(s => s.id !== id)
      .map(s => ({...s, transitions: s.transitions.map(t => t.to === id ? {...t, to: null} : t)})));
  }
  move(index: number, by: number): void {
    this.draft.update(steps => { const next = [...steps]; [next[index], next[index + by]] = [next[index + by], next[index]]; return next; });
  }
  addTransition(id: number): void {
    // A sensible first guess the person then adjusts: move on to the next step, or finish from the last one.
    const steps = this.draft(); const at = steps.findIndex(s => s.id === id);
    const used = new Set(steps[at]?.transitions.map(t => t.action));
    const nextStep = steps[at + 1]?.id ?? null;
    const ends = (a: WorkflowAction) => !!this.catalog()[a];
    const action = ACTIONS.find(a => !used.has(a) && (nextStep === null ? ends(a) : !ends(a))) ?? ACTIONS.find(a => !used.has(a)) ?? 'APPROVE';
    const to = ends(action) ? null : nextStep;
    this.draft.update(list => list.map(s => s.id === id ? {...s, transitions: [...s.transitions, {action, to, roles: [], requiresComment: false}]} : s));
  }
  removeTransition(id: number, index: number): void {
    this.draft.update(steps => steps.map(s => s.id === id ? {...s, transitions: s.transitions.filter((_, i) => i !== index)} : s));
  }
  discard(): void {
    const w = this.workflow();
    if (w) this.apply(w);
  }

  async canLeave(): Promise<boolean> {
    if (!this.dirty()) return true;
    const {isConfirmed} = await this.notificationService.confirmation({title: 'Leave without saving?', message: 'Your changes to the steps will be lost.'});
    return isConfirmed;
  }

  saveDesign(): void {
    this.run('design', SAVE_WORKFLOW_DESIGN, {workflowUid: this.uid, steps: toSpec(this.draft())}, true);
  }

  publish(): void {
    this.confirm(`Publish ${this.workflow()?.name}?`, 'New records will follow this design from now on.', () => this.run('publish', PUBLISH_WORKFLOW, {uid: this.uid}));
  }

  revert(): void {
    this.confirm('Return to draft?', 'New records can\'t start this workflow until it is published again. Records already on their way carry on.',
      () => this.run('revert', REVERT_WORKFLOW_TO_DRAFT, {uid: this.uid}));
  }

  archive(): void {
    this.confirm(`Archive ${this.workflow()?.name}?`, 'It stops governing new records. You can return it to draft later.',
      () => this.run('archive', ARCHIVE_WORKFLOW, {uid: this.uid}));
  }

  remove(): void {
    this.confirm(`Delete ${this.workflow()?.name}?`, 'A workflow with records still in progress can\'t be deleted.', async () => {
      this.busy.set('delete');
      try {
        const response: any = await this.graphqlService.mutate({mutation: DELETE_WORKFLOW, variables: {uid: this.uid}});
        const result = response?.data?.deleteWorkflow;
        if (result?.status) {
          this.baseline.set(JSON.stringify(toSpec(this.draft())));
          this.notificationService.successMessageWithRedirect(result?.message, '/admin/workflows/designs');
        } else {
          this.notificationService.errorMessage(result?.message);
        }
      } finally {
        this.busy.set(null);
      }
    });
  }

  editDetails(): void {
    const workflow = this.workflow();
    if (!workflow) return;
    this.settingsService.openDialogModal({
      component: EditWorkflowDetailsComponent, width: '560px', data: {workflow, entity: this.storeEntity} as EditWorkflowDetailsDialogData,
    });
  }

  /** Every call here answers the whole workflow, which replaces the stored one. */
  private run(key: string, mutation: DocumentNode, input: Record<string, unknown>, isInput = false): void {
    this.busy.set(key);
    this.store.dispatch(StoreItemActions.createUpdateStoreItem({mutation, input, entity: this.storeEntity, isInput}));
  }

  private confirm(title: string, message: string, then: () => void): void {
    this.notificationService.confirmation({title, message}).then(({isConfirmed}) => isConfirmed && then());
  }
}
