import {ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {StatusChipComponent} from '../status-chip/status-chip.component';
import {DialogService} from '../../../services/dialog.service';
import {WorkflowActionData, WorkflowActionDialogComponent} from './workflow-action-dialog/workflow-action-dialog.component';
import {GraphqlService} from '../../../services/graphql.service';
import {NotificationService} from '../../../services/notification.service';
import {dateTime, relativeTime} from '../../helpers/format';
import {ENTITY_WORKFLOW_STATE, EXECUTE_WORKFLOW_ACTION} from '../../../store/entities/workflow/workflow.graphql';
import {ACTION_LABELS, itemTone, WorkflowAction, WorkflowEvent, WorkflowItem} from '../../../store/entities/workflow/workflow.model';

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
  imports: [MatButtonModule, StatusChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './workflow-panel.component.html',
  styleUrl: './workflow-panel.component.scss',
})
export class WorkflowPanelComponent {
  private readonly graphqlService = inject(GraphqlService);
  private readonly notificationService = inject(NotificationService);
  private readonly dialog = inject(DialogService);

  readonly entityUid = input.required<string>();
  /** Shown when the record has never entered a workflow. */
  readonly emptyText = input('This record is not in an approval workflow.');
  /** Fires after an action succeeds, with the record's new place in the workflow. */
  readonly changed = output<WorkflowItem>();

  protected readonly state = signal<State | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal<WorkflowAction | null>(null);
  protected readonly dateTime = dateTime;
  protected readonly relative = relativeTime;
  private readonly primaryAction = computed(() => this.state()?.availableActions.find(a => a.action === 'APPROVE' || a.action === 'SUBMIT')?.action
    ?? this.state()?.availableActions[0]?.action);

  constructor() {
    effect(() => { const uid = this.entityUid(); untracked(() => void this.load(uid)); });
  }

  async load(uid = this.entityUid()): Promise<void> {
    this.loading.set(true);
    try {
      const response: any = await this.graphqlService.query({query: ENTITY_WORKFLOW_STATE, variables: {entityUid: uid}});
      const result = response?.data?.getEntityWorkflowState;
      if (result?.status) { this.state.set(result.data ?? null); this.error.set(null); } else { this.error.set(result?.message ?? null); }
    } finally { this.loading.set(false); }
  }

  protected label(action: WorkflowAction): string { return ACTION_LABELS[action] ?? action; }
  protected tone(item: WorkflowItem): {label: string; tone: string} {
    return itemTone(item);
  }
  protected primary(a: AvailableAction): boolean { return a.action === this.primaryAction(); }
  protected next(a: AvailableAction): string { return a.toStepName ? `Moves it to ${a.toStepName}.` : 'Finishes the workflow.'; }

  /** Actions that need a comment, or that finish or send back the record, ask first; the rest run straight away. */
  protected choose(a: AvailableAction): void {
    if (a.requiresComment || a.isTerminal || a.action === 'RETURN' || a.action === 'REQUEST_CHANGES') {
      void this.dialog.open<boolean, WorkflowActionData>({component: WorkflowActionDialogComponent, width: '460px',
        data: {title: this.label(a.action), sub: this.next(a), requiresComment: !!a.requiresComment, run: comment => this.execute(a, comment)}});
      return;
    }
    void this.execute(a, '');
  }

  private async execute(a: AvailableAction, comment: string): Promise<boolean> {
    this.busy.set(a.action);
    try {
      const response: any = await this.graphqlService.mutate({
        mutation: EXECUTE_WORKFLOW_ACTION, variables: {entityUid: this.entityUid(), action: a.action, comment: comment || null},
      });
      const result = response?.data?.executeWorkflowAction;
      if (!result?.status) { this.notificationService.errorMessage(result?.message); return false; }
      this.notificationService.successMessage(result?.message);
      this.changed.emit(result.data);
      await this.load();
      return true;
    } finally { this.busy.set(null); }
  }
}
