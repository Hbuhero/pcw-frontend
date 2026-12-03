import {ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ButtonComponent, DialogComponent, ModalHeaderComponent, StatusChipComponent, TextareaComponent} from '../../ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {NotificationService} from '../../../services/notification.service';
import {dateTime, relativeTime} from '../../helpers/format';
import {ENTITY_WORKFLOW_STATE, EXECUTE_WORKFLOW_ACTION} from '../../../store/entities/workflow/workflow.graphql';
import {ACTION_LABELS, ITEM_TONES, WorkflowAction, WorkflowEvent, WorkflowItem} from '../../domain/workflow';

export interface AvailableAction { action: WorkflowAction; toStepName: string | null; isTerminal: boolean; requiresComment: boolean; }
interface State { item: WorkflowItem | null; availableActions: AvailableAction[]; history: WorkflowEvent[]; }

/**
 * Where a record stands in its workflow, the actions the signed-in person may take on it now, and
 * its history. Drop it on any detail page: `<pcw-workflow-panel [entityUid]="rental.uid" (changed)="reload()"/>`.
 * The backend decides which actions are offered (by step and role), so the panel never guesses.
 */
@Component({
  selector: 'pcw-workflow-panel',
  standalone: true,
  imports: [FormsModule, ButtonComponent, DialogComponent, ModalHeaderComponent, StatusChipComponent, TextareaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="panel" aria-label="Approval">
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      @else if (loading() && !state()) { <p class="muted">Loading…</p> }
      @else if (state()?.item; as item) {
        <header>
          <div>
            <h3>{{ item.workflowName }}</h3>
            <p class="muted">
              @if (item.status === 'IN_PROGRESS') { At <strong>{{ item.currentStepName }}</strong>@if (item.dueAt) { · due {{ relative(item.dueAt) }} } }
              @else { Finished {{ item.closedAt ? dateTime(item.closedAt) : '' }} }
            </p>
          </div>
          <ea-status-chip [tone]="tone(item).tone">{{ tone(item).label }}</ea-status-chip>
        </header>
        @if (state()!.availableActions.length) {
          <div class="actions">
            @for (a of state()!.availableActions; track a.action) {
              <ea-button size="sm" [variant]="primary(a) ? 'primary' : 'secondary'" [disabled]="!!busy()" [busy]="busy() === a.action" (pressed)="choose(a)">
                {{ label(a.action) }}
              </ea-button>
            }
          </div>
        }
        @if (state()!.history.length) {
          <ol class="history">
            @for (e of state()!.history; track e.uid) {
              <li>
                <span><strong>{{ label(e.action) }}</strong> by {{ e.actorName || 'the system' }}@if (e.roleName) { ({{ e.roleName }}) }</span>
                <span class="muted small">{{ dateTime(e.createdAt) }} · {{ e.fromStepName || 'Start' }} → {{ e.toStepName || 'finished' }}</span>
                @if (e.comment) { <q>{{ e.comment }}</q> }
              </li>
            }
          </ol>
        }
      } @else {
        <p class="muted">{{ emptyText() }}</p>
      }
    </section>

    <ea-dialog [open]="!!pending()" [width]="460" [ariaLabel]="pending() ? label(pending()!.action) : 'Action'" (close)="pending.set(null)">
      <ea-modal-header [title]="pending() ? label(pending()!.action) : ''" [sub]="pending() ? next(pending()!) : null" (close)="pending.set(null)"/>
      <form class="dialog-body" (ngSubmit)="confirmPending()" novalidate>
        <ea-textarea name="comment" [label]="pending()?.requiresComment ? 'Comment' : 'Comment (optional)'" [rows]="4" [required]="!!pending()?.requiresComment"
          [(ngModel)]="comment" [error]="tried() && pending()?.requiresComment && !comment.trim() ? 'Say why; the next person will see it.' : null"/>
        <div class="dialog-actions">
          <ea-button variant="secondary" size="md" (pressed)="pending.set(null)">Cancel</ea-button>
          <ea-button type="submit" size="md" [busy]="!!busy()">{{ pending() ? label(pending()!.action) : 'Confirm' }}</ea-button>
        </div>
      </form>
    </ea-dialog>
  `,
  styles: [`
    :host { display:block; }
    .panel { display:grid; gap:14px; }
    header { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; }
    h3 { margin:0; font-size:15px; font-weight:600; } header p { margin:4px 0 0; font-size:14px; }
    .muted { color:var(--color-text-secondary); } .small { font-size:12px; } .error { margin:0; color:var(--color-danger); font-size:14px; }
    .actions { display:flex; gap:8px; flex-wrap:wrap; }
    .history { list-style:none; margin:0; padding:0 0 0 14px; border-left:2px solid var(--color-border); display:grid; gap:12px; }
    .history li { display:grid; gap:2px; font-size:14px; position:relative; }
    .history li::before { content:''; position:absolute; left:-20px; top:6px; width:10px; height:10px; border-radius:50%; background:var(--color-border); }
    q { color:var(--color-text-secondary); font-style:italic; }
    .dialog-body { display:grid; gap:16px; padding:0 24px 24px; } .dialog-actions { display:flex; justify-content:flex-end; gap:12px; }
  `],
})
export class WorkflowPanelComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);

  readonly entityUid = input.required<string>();
  /** Shown when the record has never entered a workflow. */
  readonly emptyText = input('This record is not in an approval workflow.');
  /** Fires after an action succeeds, with the record's new place in the workflow. */
  readonly changed = output<WorkflowItem>();

  protected readonly state = signal<State | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal<WorkflowAction | null>(null);
  protected readonly pending = signal<AvailableAction | null>(null);
  protected readonly tried = signal(false);
  protected comment = '';
  protected readonly dateTime = dateTime;
  protected readonly relative = relativeTime;
  private readonly primaryAction = computed(() => this.state()?.availableActions.find(a => a.action === 'APPROVE' || a.action === 'SUBMIT')?.action
    ?? this.state()?.availableActions[0]?.action);

  constructor() {
    effect(() => { const uid = this.entityUid(); untracked(() => void this.load(uid)); });
  }

  async load(uid = this.entityUid()): Promise<void> {
    this.loading.set(true);
    try { this.state.set(await this.api.get<State>(ENTITY_WORKFLOW_STATE, {entityUid: uid})); this.error.set(null); }
    catch (e) { this.error.set(errorMessage(e)); } finally { this.loading.set(false); }
  }

  protected label(action: WorkflowAction): string { return ACTION_LABELS[action] ?? action; }
  protected tone(item: WorkflowItem): {label: string; tone: string} {
    return item.isOverdue && item.status === 'IN_PROGRESS' ? {label: 'Overdue', tone: 'rose'} : ITEM_TONES[item.status];
  }
  protected primary(a: AvailableAction): boolean { return a.action === this.primaryAction(); }
  protected next(a: AvailableAction): string { return a.toStepName ? `Moves it to ${a.toStepName}.` : 'Finishes the workflow.'; }

  /** Actions that need a comment, or that finish or send back the record, ask first; the rest run straight away. */
  protected choose(a: AvailableAction): void {
    if (a.requiresComment || a.isTerminal || a.action === 'RETURN' || a.action === 'REQUEST_CHANGES') {
      this.comment = ''; this.tried.set(false); this.pending.set(a); return;
    }
    void this.execute(a, '');
  }
  protected async confirmPending(): Promise<void> {
    const a = this.pending(); this.tried.set(true);
    if (!a || (a.requiresComment && !this.comment.trim())) return;
    if (await this.execute(a, this.comment.trim())) this.pending.set(null);
  }

  private async execute(a: AvailableAction, comment: string): Promise<boolean> {
    this.busy.set(a.action);
    try {
      const {data, message} = await this.api.run<WorkflowItem>(EXECUTE_WORKFLOW_ACTION, {entityUid: this.entityUid(), action: a.action, comment: comment || null});
      this.toast.successSnackbar(message); this.changed.emit(data); await this.load(); return true;
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); return false; } finally { this.busy.set(null); }
  }
}
