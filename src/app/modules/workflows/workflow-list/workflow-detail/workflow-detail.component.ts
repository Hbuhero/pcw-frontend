import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatCheckboxModule} from '@angular/material/checkbox';
import {MatChipsModule} from '@angular/material/chips';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import {MatInputModule} from '@angular/material/input';
import {MatSelectModule} from '@angular/material/select';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {DataTableComponent} from '../../../../shared/components/data-table/data-table.component';
import {DataColumn} from '../../../../shared/components/data-table/data-table.model';
import {StatusChipComponent} from '../../../../shared/components/status-chip/status-chip.component';
import {SelectOption} from '../../../../shared/interfaces/data.interfaces';
import {DialogService} from '../../../../services/dialog.service';
import {EditWorkflowDetailsComponent} from './edit-workflow-details/edit-workflow-details.component';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {AccessService} from '../../../../services/access.service';
import {NotificationService} from '../../../../services/notification.service';
import {dateTime} from '../../../../shared/helpers/format';
import {ROLE_CHOICES} from '../../../../store/entities/user-management/roles.graphql';
import {
  ARCHIVE_WORKFLOW, DELETE_WORKFLOW, PUBLISH_WORKFLOW, REVERT_WORKFLOW_TO_DRAFT, SAVE_WORKFLOW_DESIGN, WORKFLOW_ACTION_CATALOG,
  WORKFLOW_DETAIL, WORKFLOW_ITEMS_PAGE,
} from '../../../../store/entities/workflow/workflow.graphql';
import {
  ACTION_LABELS, ActionCatalog, checkDesign, DraftStep, DraftTransition, ITEM_TONES, ItemStatus, newStepId, Role, STATUS_TONES, toDraft, toSpec,
  Workflow, WorkflowAction, WorkflowItem,
} from '../../../../shared/domain/workflow';

const ACTIONS = Object.keys(ACTION_LABELS) as WorkflowAction[];

/** One workflow: its details, its state, and the designer for its steps and actions. */
@Component({
  selector: 'pcw-workflow-detail-page',
  standalone: true,
  imports: [RouterLink, MatButtonModule, MatCheckboxModule, MatChipsModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule,
    DataTableComponent, StatusChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './workflow-detail.component.html',
  styleUrl: './workflow-detail.component.scss',
})
export class WorkflowDetailComponent {
  private readonly api = inject(ApiService);
  private readonly access = inject(AccessService);
  private readonly router = inject(Router);
  private readonly toast = inject(NotificationService);
  private readonly dialog = inject(DialogService);
  private readonly uid = inject(ActivatedRoute).snapshot.paramMap.get('uid') ?? '';

  protected readonly workflow = signal<Workflow | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal<string | null>(null);
  protected readonly catalog = signal<ActionCatalog>({});
  protected readonly roles = signal<Role[]>([]);
  protected readonly draft = signal<DraftStep[]>([]);
  private readonly baseline = signal('[]');
  protected readonly items = signal<WorkflowItem[]>([]);
  protected readonly itemsLoading = signal(false);

  protected readonly editable = computed(() => this.workflow()?.status === 'DRAFT' && this.access.can('can_manage_workflow_steps'));
  protected readonly dirty = computed(() => JSON.stringify(toSpec(this.draft())) !== this.baseline());
  protected readonly problems = computed(() => checkDesign(this.draft(), this.catalog()));
  protected readonly saveBlocked = computed(() => this.problems().some(p => p.blocksSave));
  protected readonly publishBlocked = computed(() => this.problems().length > 0);
  protected readonly generalProblems = computed(() => this.problems().filter(p => p.stepId === null));
  protected readonly actionOptions: SelectOption<WorkflowAction>[] = ACTIONS.map(a => ({value: a, label: ACTION_LABELS[a]}));

  protected readonly itemColumns: DataColumn[] = [
    {key: 'record', label: 'Record'}, {key: 'step', label: 'Now at'}, {key: 'due', label: 'Due'}, {key: 'status', label: 'State', type: 'chip'},
  ];
  protected readonly itemRows = computed(() => this.items().map(i => ({
    uid: i.uid, record: {text: i.entityType, sub: i.entityUid}, step: i.currentStepName || '—',
    due: i.dueAt ? {text: dateTime(i.dueAt), color: i.isOverdue ? 'var(--color-danger)' : undefined} : '—',
    status: i.isOverdue && i.status === 'IN_PROGRESS' ? {label: 'Overdue', tone: 'rose'} : ITEM_TONES[i.status as ItemStatus],
  })));

  constructor() {
    void this.load();
    this.api.list<{action: WorkflowAction; endsWorkflowAs: ItemStatus | null}>(WORKFLOW_ACTION_CATALOG)
      .then(list => this.catalog.set(Object.fromEntries(list.map(a => [a.action, a.endsWorkflowAs])) as ActionCatalog), () => undefined);
    if (this.access.can('can_view_roles')) {
      this.api.page<Role>(ROLE_CHOICES, {size: 200, sortBy: 'name', sortDirection: 'ASC'}, {filtering: {active: true}})
        .then(page => this.mergeRoles(page.items), () => undefined);
    }
    if (this.access.can('can_view_workflow_executions')) void this.loadItems();
  }

  private async load(): Promise<void> {
    try { this.apply(await this.api.one<Workflow>(WORKFLOW_DETAIL, {uid: this.uid})); }
    catch (e) { this.error.set(errorMessage(e)); }
  }
  private async loadItems(): Promise<void> {
    this.itemsLoading.set(true);
    try {
      const page = await this.api.page<WorkflowItem>(WORKFLOW_ITEMS_PAGE, {size: 10, sortBy: 'createdAt', sortDirection: 'DESC'}, {filtering: {workflowUid: this.uid}});
      this.items.set(page.items);
    } catch { this.items.set([]); } finally { this.itemsLoading.set(false); }
  }
  private apply(workflow: Workflow): void {
    this.workflow.set(workflow);
    const draft = toDraft(workflow.steps ?? []);
    this.draft.set(draft); this.baseline.set(JSON.stringify(toSpec(draft)));
    this.mergeRoles((workflow.steps ?? []).flatMap(s => s.transitions.flatMap(t => t.roles)));
  }
  private mergeRoles(more: Role[]): void {
    const byUid = new Map(this.roles().map(r => [r.uid, r]));
    more.forEach(r => byUid.set(r.uid, r));
    this.roles.set([...byUid.values()].sort((a, b) => a.name.localeCompare(b.name)));
  }

  protected text(event: Event): string { return (event.target as HTMLInputElement).value; }
  protected can(permission: string): boolean { return this.access.can(permission); }
  protected tone(w: Workflow): {label: string; tone: string} { return STATUS_TONES[w.status]; }
  protected label(action: WorkflowAction): string { return ACTION_LABELS[action] ?? action; }
  protected stepProblems(id: number) { return this.problems().filter(p => p.stepId === id); }
  protected targetOptions(action: WorkflowAction): SelectOption<number | null>[] {
    const ends = this.catalog()[action];
    return [...(ends ? [{value: null, label: `Finishes: ${ITEM_TONES[ends].label.toLowerCase()}`}] : []),
      ...this.draft().map((s, i) => ({value: s.id, label: `${i + 1}. ${s.name.trim() || 'Unnamed step'}`}))];
  }
  protected targetName(t: DraftTransition): string {
    if (t.to === null) { const ends = this.catalog()[t.action]; return ends ? `finishes: ${ITEM_TONES[ends].label.toLowerCase()}` : 'finishes'; }
    return this.draft().find(s => s.id === t.to)?.name ?? '—';
  }
  protected roleNames(t: DraftTransition): string {
    return t.roles.length ? t.roles.map(uid => this.roles().find(r => r.uid === uid)?.name ?? 'a role').join(', ') : 'Anyone who can see the record';
  }

  // ── Editing the draft (immutable updates keep the computed checks honest) ──
  protected patchStep(id: number, patch: Partial<DraftStep>): void {
    this.draft.update(steps => steps.map(s => s.id === id ? {...s, ...patch} : s));
  }
  protected patchTransition(id: number, index: number, patch: Partial<DraftTransition>): void {
    this.draft.update(steps => steps.map(s => s.id !== id ? s : {...s, transitions: s.transitions.map((t, i) => i === index ? {...t, ...patch} : t)}));
  }
  protected addStep(): void {
    this.draft.update(steps => [...steps, {id: newStepId(), name: '', entityStatus: '', slaHours: '', transitions: []}]);
  }
  protected removeStep(id: number): void {
    // Actions that led to the removed step lose their target and are flagged until re-pointed.
    this.draft.update(steps => steps.filter(s => s.id !== id)
      .map(s => ({...s, transitions: s.transitions.map(t => t.to === id ? {...t, to: null} : t)})));
  }
  protected move(index: number, by: number): void {
    this.draft.update(steps => { const next = [...steps]; [next[index], next[index + by]] = [next[index + by], next[index]]; return next; });
  }
  protected addTransition(id: number): void {
    // A sensible first guess the person then adjusts: move on to the next step, or finish from the last one.
    const steps = this.draft(); const at = steps.findIndex(s => s.id === id);
    const used = new Set(steps[at]?.transitions.map(t => t.action));
    const nextStep = steps[at + 1]?.id ?? null;
    const ends = (a: WorkflowAction) => !!this.catalog()[a];
    const action = ACTIONS.find(a => !used.has(a) && (nextStep === null ? ends(a) : !ends(a))) ?? ACTIONS.find(a => !used.has(a)) ?? 'APPROVE';
    const to = ends(action) ? null : nextStep;
    this.draft.update(list => list.map(s => s.id === id ? {...s, transitions: [...s.transitions, {action, to, roles: [], requiresComment: false}]} : s));
  }
  protected removeTransition(id: number, index: number): void {
    this.draft.update(steps => steps.map(s => s.id === id ? {...s, transitions: s.transitions.filter((_, i) => i !== index)} : s));
  }
  protected discard(): void { const w = this.workflow(); if (w) this.apply(w); }

  async canLeave(): Promise<boolean> {
    return !this.dirty() || this.dialog.confirmation({title: 'Leave without saving?', message: 'Your changes to the steps will be lost.', confirmLabel: 'Leave', tone: 'rose'});
  }

  protected async saveDesign(): Promise<void> {
    await this.act('design', () => this.api.run<Workflow>(SAVE_WORKFLOW_DESIGN, {input: {workflowUid: this.uid, steps: toSpec(this.draft())}}));
  }
  protected async publish(): Promise<void> {
    if (!await this.dialog.confirmation({title: `Publish ${this.workflow()?.name}?`, confirmLabel: 'Publish',
      message: 'New records will follow this design from now on.'})) return;
    await this.act('publish', () => this.api.run<Workflow>(PUBLISH_WORKFLOW, {uid: this.uid}));
  }
  protected async revert(): Promise<void> {
    if (!await this.dialog.confirmation({title: 'Return to draft?', confirmLabel: 'Return to draft',
      message: 'New records can\'t start this workflow until it is published again. Records already on their way carry on.'})) return;
    await this.act('revert', () => this.api.run<Workflow>(REVERT_WORKFLOW_TO_DRAFT, {uid: this.uid}));
  }
  protected async archive(): Promise<void> {
    if (!await this.dialog.confirmation({title: `Archive ${this.workflow()?.name}?`, confirmLabel: 'Archive',
      message: 'It stops governing new records. You can return it to draft later.'})) return;
    await this.act('archive', () => this.api.run<Workflow>(ARCHIVE_WORKFLOW, {uid: this.uid}));
  }
  protected async remove(): Promise<void> {
    if (!await this.dialog.confirmation({title: `Delete ${this.workflow()?.name}?`, tone: 'rose', confirmLabel: 'Delete',
      message: 'A workflow with records still in progress can\'t be deleted.'})) return;
    this.busy.set('delete');
    try {
      const {message} = await this.api.run(DELETE_WORKFLOW, {uid: this.uid});
      this.toast.successSnackbar(message); this.baseline.set(JSON.stringify(toSpec(this.draft())));
      void this.router.navigate(['/admin/workflows/designs']);
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }

  protected async editDetails(): Promise<void> {
    const w = this.workflow(); if (!w) return;
    const updated = await this.dialog.open<Workflow, Workflow>({component: EditWorkflowDetailsComponent, data: w, width: '520px'});
    if (updated) this.workflow.set({...updated, steps: this.workflow()?.steps});
  }

  /** Runs a call that answers the whole workflow; keeps unsaved design edits only when the call was not about the design. */
  private async act(key: string, call: () => Promise<{data: Workflow; message: string}>): Promise<void> {
    this.busy.set(key);
    try {
      const {data, message} = await call();
      if (key === 'design' || !this.dirty()) this.apply(data); else this.workflow.set(data);
      this.toast.successSnackbar(message);
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }
}
