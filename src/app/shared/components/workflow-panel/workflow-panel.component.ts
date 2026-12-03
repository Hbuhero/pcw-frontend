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
  templateUrl: './workflow-panel.component.html',
  styleUrl: './workflow-panel.component.scss',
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
