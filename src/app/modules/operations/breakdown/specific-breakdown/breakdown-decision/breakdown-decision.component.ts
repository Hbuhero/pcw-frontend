import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../../shared/helpers/forms';
import {AppValidators} from '../../../../../shared/validators/input-validators';
import {DialogCloseGuard} from '../../../../../services/dialog.service';
import {WorkLogIncident} from '../../../../../store/entities/work-log/work-log.model';
import {WorkLogService} from '../../../../../services/work-log.service';

/** READY releases a repaired machine for use; CORRECT fixes the incident's name and description. */
export type BreakdownDecision = 'READY' | 'CORRECT';
export interface BreakdownDecisionData { action: BreakdownDecision; incident: WorkLogIncident; }

/** Closes with true once saved. */
@Component({
  selector: 'pcw-breakdown-decision',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './breakdown-decision.component.html',
})
export class BreakdownDecisionComponent implements DialogCloseGuard {
  protected readonly data = inject<BreakdownDecisionData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<BreakdownDecisionComponent, boolean>);
  private readonly work = inject(WorkLogService);

  protected readonly action = this.data.action;
  protected readonly title = this.action === 'READY' ? 'Mark equipment ready' : 'Correct incident';
  protected readonly form = inject(FormBuilder).nonNullable.group({
    title: [this.data.incident.title, this.action === 'CORRECT' ? AppValidators.requiredText : []],
    description: [this.data.incident.description],
    reason: ['', this.action === 'READY' ? AppValidators.requiredText : []],
  });
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  protected async submit(formEl: HTMLElement): Promise<void> {
    if (this.saving() || !readyToSubmit(this.form, formEl)) return;
    const {title, description, reason} = this.form.getRawValue();
    const uid = this.data.incident.uid;
    this.saving.set(true); this.serverError.set(null);
    try {
      if (this.action === 'READY') await this.work.markReady(uid, reason);
      else await this.work.correctIncident(uid, title.trim(), description, reason);
      this.ref.close(true);
    } catch (e) { this.serverError.set((e as Error).message); } finally { this.saving.set(false); }
  }
}
