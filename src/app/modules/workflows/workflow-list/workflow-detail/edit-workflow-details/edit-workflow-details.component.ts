import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../../shared/helpers/forms';
import {AppValidators} from '../../../../../shared/validators/input-validators';
import {ApiService, errorMessage} from '../../../../../services/api.service';
import {DialogCloseGuard} from '../../../../../services/dialog.service';
import {NotificationService} from '../../../../../services/notification.service';
import {UPDATE_WORKFLOW} from '../../../../../store/entities/workflow/workflow.graphql';
import {Workflow} from '../../../../../shared/domain/workflow';
import {workflowKeyRule} from '../../new-workflow/new-workflow.component';

/** A workflow's name, key (drafts only) and purpose. Closes with the updated workflow. */
@Component({
  selector: 'pcw-edit-workflow-details',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './edit-workflow-details.component.html',
})
export class EditWorkflowDetailsComponent implements DialogCloseGuard {
  protected readonly workflow = inject<Workflow>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<EditWorkflowDetailsComponent, Workflow>);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);

  protected readonly draft = this.workflow.status === 'DRAFT';
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: [this.workflow.name, AppValidators.requiredText],
    key: [{value: this.workflow.key, disabled: !this.draft}, [AppValidators.requiredText, workflowKeyRule]],
    description: [this.workflow.description ?? ''],
  });
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  protected async save(formEl: HTMLElement): Promise<void> {
    if (this.saving() || !readyToSubmit(this.form, formEl)) return;
    const f = this.form.getRawValue();
    this.saving.set(true); this.serverError.set(null);
    try {
      const {data} = await this.api.run<Workflow>(UPDATE_WORKFLOW, {input: {uid: this.workflow.uid, name: f.name.trim(), key: f.key.trim(), description: f.description.trim()}});
      this.toast.successSnackbar('Details saved.');
      this.ref.close(data);
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }
}
