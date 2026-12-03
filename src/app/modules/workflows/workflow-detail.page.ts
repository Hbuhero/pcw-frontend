import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {
  ButtonComponent, CheckboxComponent, ChipGroupComponent, ChoiceOption, ConfirmService, DataColumn, DataTableComponent, DialogComponent, InputComponent,
  ModalHeaderComponent, SelectComponent, SelectOption, StatusChipComponent, TextareaComponent,
} from '../../shared/ui';
import {ApiService, errorMessage} from '../../services/api.service';
import {AccessService} from '../../services/access.service';
import {NotificationService} from '../../services/notification.service';
import {ADMIN_STYLES} from '../../shared/components/admin/admin.styles';
import {editor} from '../../shared/components/admin/editor';
import {dateTime} from '../../shared/helpers/format';
import {ROLE_CHOICES} from '../../store/entities/user-management/roles.graphql';
import {
  ARCHIVE_WORKFLOW, DELETE_WORKFLOW, PUBLISH_WORKFLOW, REVERT_WORKFLOW_TO_DRAFT, SAVE_WORKFLOW_DESIGN, UPDATE_WORKFLOW, WORKFLOW_ACTION_CATALOG,
  WORKFLOW_DETAIL, WORKFLOW_ITEMS_PAGE,
} from '../../store/entities/workflow/workflow.graphql';
import {
  ACTION_LABELS, ActionCatalog, checkDesign, DraftStep, DraftTransition, ITEM_TONES, ItemStatus, newStepId, Role, STATUS_TONES, toDraft, toSpec,
  Workflow, WorkflowAction, WorkflowItem,
} from '../../shared/domain/workflow';

const ACTIONS = Object.keys(ACTION_LABELS) as WorkflowAction[];

/** One workflow: its details, its state, and the designer for its steps and actions. */
@Component({
  selector: 'pcw-workflow-detail-page',
  standalone: true,
  imports: [FormsModule, RouterLink, ButtonComponent, CheckboxComponent, ChipGroupComponent, DataTableComponent, DialogComponent, InputComponent,
    ModalHeaderComponent, SelectComponent, StatusChipComponent, TextareaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/admin/workflows/designs" class="back">← All workflows</a>
    @if (error()) { <p class="server-error" role="alert">{{ error() }}</p> }
    @else if (workflow(); as w) {
      <section class="card stack">
        <header>
          <div>
            <h2>{{ w.name }} <ea-status-chip [tone]="tone(w).tone">{{ tone(w).label }}</ea-status-chip></h2>
            <p><span class="mono">{{ w.key }}</span>@if (w.description) { · {{ w.description }} }</p>
          </div>
          <div class="actions">
            @if (can('can_delete_workflow') && w.status !== 'PUBLISHED') {
              <ea-button variant="ghost" size="sm" icon="trash" [disabled]="!!busy()" [busy]="busy() === 'delete'" (pressed)="remove()">Delete</ea-button>
            }
            @if (can('can_edit_workflow')) {
              @if (w.status !== 'ARCHIVED') { <ea-button variant="ghost" size="sm" [disabled]="!!busy()" [busy]="busy() === 'archive'" (pressed)="archive()">Archive</ea-button> }
              <ea-button variant="secondary" size="sm" icon="edit" (pressed)="startDetails()">Edit details</ea-button>
            }
            @if (can('can_approve_workflow')) {
              @if (w.status === 'DRAFT') {
                <ea-button size="sm" icon="check" [disabled]="!!busy() || dirty() || publishBlocked()" [busy]="busy() === 'publish'" (pressed)="publish()">Publish</ea-button>
              } @else {
                <ea-button variant="secondary" size="sm" icon="undo" [disabled]="!!busy()" [busy]="busy() === 'revert'" (pressed)="revert()">Return to draft</ea-button>
              }
            }
          </div>
        </header>
        @if (w.status === 'DRAFT' && can('can_approve_workflow') && (dirty() || publishBlocked())) {
          <p class="muted small">{{ dirty() ? 'Save the design before publishing.' : 'Fix the problems below before publishing.' }}</p>
        }
        @if (w.status !== 'DRAFT') {
          <p class="muted small">{{ w.status === 'PUBLISHED' ? 'In use: new records follow this design.' : 'Archived: no new records start it.' }} Return it to draft to change the design; records already on their way carry on.</p>
        }
      </section>

      <section class="card stack">
        <header><div><h2>Steps</h2><p>Records start at the first step. Each action moves the record on, or finishes the workflow.</p></div></header>
        @for (step of draft(); track step.id; let i = $index; let last = $last) {
          <article class="step" [class.flagged]="stepProblems(step.id).length">
            <div class="step-head">
              <span class="number" aria-hidden="true">{{ i + 1 }}</span>
              @if (editable()) {
                <ea-input class="grow" label="Step name" [ngModel]="step.name" (ngModelChange)="patchStep(step.id, {name: $event})"/>
                <ea-input label="Record status" placeholder="Optional" [ngModel]="step.entityStatus" (ngModelChange)="patchStep(step.id, {entityStatus: $event})"
                  hint="Set on the record at this step."/>
                <ea-input label="Time limit (hours)" type="number" [min]="1" placeholder="None" [ngModel]="step.slaHours" (ngModelChange)="patchStep(step.id, {slaHours: $event})"/>
                <div class="tools">
                  <ea-button variant="ghost" size="xs" [disabled]="i === 0" (pressed)="move(i, -1)" [attr.aria-label]="'Move ' + step.name + ' up'">↑</ea-button>
                  <ea-button variant="ghost" size="xs" [disabled]="last" (pressed)="move(i, 1)" [attr.aria-label]="'Move ' + step.name + ' down'">↓</ea-button>
                  <ea-button variant="ghost" size="xs" icon="trash" (pressed)="removeStep(step.id)" [attr.aria-label]="'Remove ' + step.name"/>
                </div>
              } @else {
                <div class="grow"><strong>{{ step.name }}</strong>
                  <p class="muted small">@if (step.entityStatus) { Sets the record to {{ step.entityStatus }}. }@if (step.slaHours) { Due within {{ step.slaHours }} hours. }</p></div>
              }
            </div>
            <ul class="transitions">
              @for (t of step.transitions; track $index; let ti = $index) {
                <li>
                  @if (editable()) {
                    <ea-select label="Action" [options]="actionOptions" [ngModel]="t.action" (ngModelChange)="patchTransition(step.id, ti, {action: $event})"/>
                    <ea-select label="Leads to" [options]="targetOptions(t.action)" [ngModel]="t.to" (ngModelChange)="patchTransition(step.id, ti, {to: $event})"/>
                    <div class="roles">
                      <span class="label">Who may do it</span>
                      <ea-chip-group [multiple]="true" [options]="roleOptions()" [ngModel]="t.roles" (ngModelChange)="patchTransition(step.id, ti, {roles: $event})"/>
                      @if (!t.roles.length) { <span class="small muted">Nobody picked: anyone who can see the record.</span> }
                    </div>
                    <ea-checkbox label="Needs a comment" [ngModel]="t.requiresComment" (ngModelChange)="patchTransition(step.id, ti, {requiresComment: $event})"/>
                    <ea-button variant="ghost" size="xs" icon="trash" (pressed)="removeTransition(step.id, ti)" [attr.aria-label]="'Remove ' + label(t.action)"/>
                  } @else {
                    <span><strong>{{ label(t.action) }}</strong> → {{ targetName(t) }}</span>
                    <span class="muted small">{{ roleNames(t) }}@if (t.requiresComment) { · needs a comment }</span>
                  }
                </li>
              } @empty { <li class="muted small">No actions yet.</li> }
            </ul>
            @if (editable()) { <ea-button variant="ghost" size="sm" icon="plus" (pressed)="addTransition(step.id)">Add action</ea-button> }
            @for (p of stepProblems(step.id); track p.message) { <p class="problem" [class.soft]="!p.blocksSave">{{ p.message }}</p> }
          </article>
        } @empty { <p class="muted">No steps yet.</p> }

        @if (editable()) {
          <div><ea-button variant="secondary" size="sm" icon="plus" (pressed)="addStep()">Add step</ea-button></div>
          @for (p of generalProblems(); track p.message) { <p class="problem" [class.soft]="!p.blocksSave">{{ p.message }}</p> }
          <div class="actions sticky">
            <ea-button variant="secondary" size="md" [disabled]="!dirty()" (pressed)="discard()">Discard changes</ea-button>
            <ea-button size="md" [disabled]="!dirty() || saveBlocked()" [busy]="busy() === 'design'" (pressed)="saveDesign()">Save design</ea-button>
          </div>
        }
      </section>

      @if (can('can_view_workflow_executions')) {
        <section class="card stack">
          <header><div><h2>Records in this workflow</h2><p>The latest first.</p></div><a routerLink="/admin/workflows/activity" class="link">All activity</a></header>
          <ea-data-table label="Records in this workflow" [columns]="itemColumns" [rows]="itemRows()" [loading]="itemsLoading()" emptyTitle="No records yet"/>
        </section>
      }
    } @else { <p class="muted">Loading…</p> }

    <ea-dialog [open]="details.open()" [width]="520" ariaLabel="Edit workflow details" (close)="details.close()">
      <ea-modal-header title="Edit details" (close)="details.close()"/>
      <form class="dialog-body" (ngSubmit)="saveDetails()" novalidate>
        <ea-input label="Name" name="name" [required]="true" [(ngModel)]="details.form.name" [error]="details.tried() && !details.form.name.trim() ? 'Enter a name.' : null"/>
        <ea-input label="Key" name="key" [readonly]="workflow()?.status !== 'DRAFT'" [(ngModel)]="details.form.key"
          [hint]="workflow()?.status !== 'DRAFT' ? 'The key can change only while the workflow is a draft.' : null"/>
        <ea-textarea label="What it is for" name="description" [rows]="3" [(ngModel)]="details.form.description"/>
        @if (details.error()) { <p class="server-error" role="alert">{{ details.error() }}</p> }
        <div class="actions">
          <ea-button variant="secondary" size="md" (pressed)="details.close()">Cancel</ea-button>
          <ea-button type="submit" size="md" [busy]="details.saving()">Save</ea-button>
        </div>
      </form>
    </ea-dialog>
  `,
  styles: [ADMIN_STYLES, `
    .back { color:var(--color-accent-ink); text-decoration:none; font-size:14px; font-weight:500; }
    .card > header h2 { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
    .link { color:var(--color-accent-ink); font-size:14px; font-weight:500; text-decoration:none; }
    .dialog-body { display:grid; gap:16px; padding:0 24px 24px; }
    .step { display:grid; gap:12px; padding:16px; border:1px solid var(--color-border); border-radius:10px; }
    .step.flagged { border-color:var(--color-danger); }
    .step-head { display:flex; gap:12px; align-items:flex-end; flex-wrap:wrap; }
    .step-head .grow { flex:1 1 220px; min-width:0; } .step-head p { margin:4px 0 0; }
    .number { display:grid; place-items:center; width:28px; height:28px; border-radius:50%; background:var(--color-surface-subtle); font-weight:600; font-size:13px; align-self:center; flex:none; }
    .tools { display:flex; gap:2px; align-self:center; }
    .transitions { list-style:none; margin:0; padding:0 0 0 40px; display:grid; gap:10px; }
    .transitions li { display:flex; gap:12px; align-items:flex-end; flex-wrap:wrap; padding-top:10px; border-top:1px dashed var(--color-border); }
    .transitions li:first-child { border-top:0; padding-top:0; }
    .transitions li > span { display:grid; gap:2px; }
    .roles { display:grid; gap:6px; flex:1 1 260px; min-width:0; } .label { font-weight:500; font-size:14px; }
    .problem { margin:0; font-size:13px; color:var(--color-danger); } .problem.soft { color:var(--color-warning, #b45309); }
    .sticky { position:sticky; bottom:0; padding:12px 0 0; background:var(--color-surface); }
    @media (max-width:767px) { .transitions { padding-left:0; } }
  `],
})
export class WorkflowDetailPage {
  private readonly api = inject(ApiService);
  private readonly access = inject(AccessService);
  private readonly router = inject(Router);
  private readonly toast = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);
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
  protected readonly details = editor(() => ({name: '', key: '', description: ''}));

  protected readonly editable = computed(() => this.workflow()?.status === 'DRAFT' && this.access.can('can_manage_workflow_steps'));
  protected readonly dirty = computed(() => JSON.stringify(toSpec(this.draft())) !== this.baseline());
  protected readonly problems = computed(() => checkDesign(this.draft(), this.catalog()));
  protected readonly saveBlocked = computed(() => this.problems().some(p => p.blocksSave));
  protected readonly publishBlocked = computed(() => this.problems().length > 0);
  protected readonly generalProblems = computed(() => this.problems().filter(p => p.stepId === null));
  protected readonly actionOptions: SelectOption<WorkflowAction>[] = ACTIONS.map(a => ({value: a, label: ACTION_LABELS[a]}));
  protected readonly roleOptions = computed<ChoiceOption<string>[]>(() => this.roles().map(r => ({value: r.uid, label: r.name})));

  protected readonly itemColumns: DataColumn[] = [
    {key: 'record', label: 'Record', flex: 2}, {key: 'step', label: 'Now at'}, {key: 'due', label: 'Due'}, {key: 'status', label: 'State', type: 'chip'},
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
    return !this.dirty() || this.confirm.ask({title: 'Leave without saving?', message: 'Your changes to the steps will be lost.', confirmLabel: 'Leave', tone: 'rose'});
  }

  protected async saveDesign(): Promise<void> {
    await this.act('design', () => this.api.run<Workflow>(SAVE_WORKFLOW_DESIGN, {input: {workflowUid: this.uid, steps: toSpec(this.draft())}}));
  }
  protected async publish(): Promise<void> {
    if (!await this.confirm.ask({title: `Publish ${this.workflow()?.name}?`, confirmLabel: 'Publish',
      message: 'New records will follow this design from now on.'})) return;
    await this.act('publish', () => this.api.run<Workflow>(PUBLISH_WORKFLOW, {uid: this.uid}));
  }
  protected async revert(): Promise<void> {
    if (!await this.confirm.ask({title: 'Return to draft?', confirmLabel: 'Return to draft',
      message: 'New records can\'t start this workflow until it is published again. Records already on their way carry on.'})) return;
    await this.act('revert', () => this.api.run<Workflow>(REVERT_WORKFLOW_TO_DRAFT, {uid: this.uid}));
  }
  protected async archive(): Promise<void> {
    if (!await this.confirm.ask({title: `Archive ${this.workflow()?.name}?`, confirmLabel: 'Archive',
      message: 'It stops governing new records. You can return it to draft later.'})) return;
    await this.act('archive', () => this.api.run<Workflow>(ARCHIVE_WORKFLOW, {uid: this.uid}));
  }
  protected async remove(): Promise<void> {
    if (!await this.confirm.ask({title: `Delete ${this.workflow()?.name}?`, tone: 'rose', confirmLabel: 'Delete',
      message: 'A workflow with records still in progress can\'t be deleted.'})) return;
    this.busy.set('delete');
    try {
      const {message} = await this.api.run(DELETE_WORKFLOW, {uid: this.uid});
      this.toast.successSnackbar(message); this.baseline.set(JSON.stringify(toSpec(this.draft())));
      void this.router.navigate(['/admin/workflows/designs']);
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }

  protected startDetails(): void { const w = this.workflow(); if (w) this.details.start(w.uid, {name: w.name, key: w.key, description: w.description}); }
  protected async saveDetails(): Promise<void> {
    const f = this.details.form;
    let updated: Workflow | null = null;
    const saved = await this.details.submit(!!f.name.trim(), async () => {
      updated = (await this.api.run<Workflow>(UPDATE_WORKFLOW, {input: {uid: this.uid, name: f.name.trim(), key: f.key.trim(), description: f.description.trim()}})).data;
    });
    if (saved && updated) { this.workflow.set({...(updated as Workflow), steps: this.workflow()?.steps}); this.toast.successSnackbar('Details saved.'); }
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
