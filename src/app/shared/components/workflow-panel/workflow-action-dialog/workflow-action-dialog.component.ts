import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../material-module/form-imports';
import {readyToSubmit} from '../../../helpers/forms';
import {AppValidators} from '../../../validators/input-validators';
import {DialogCloseGuard} from '../../../helpers/dialog-close';

/** `run` performs the action with the comment and resolves true when it succeeded (it reports its own errors). */
export interface WorkflowActionData { title: string; sub: string; requiresComment: boolean; run: (comment: string) => Promise<boolean>; }

/** Confirm a workflow action that finishes, sends back or needs a comment. Closes with true once done. */
@Component({
  selector: 'app-workflow-action-dialog',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal-header [title]="data.title" [sub]="data.sub"/>
    <form #nativeForm [formGroup]="form" (ngSubmit)="submit(nativeForm)" novalidate>
      <mat-dialog-content>
        <mat-form-field appearance="outline">
          <mat-label>{{ data.requiresComment ? 'Comment' : 'Comment (optional)' }}</mat-label>
          <textarea matInput formControlName="comment" rows="4" [required]="data.requiresComment"></textarea>
          <mat-hint>The next person in the workflow sees this.</mat-hint>
          <mat-error>{{ form.controls.comment | fieldError }}</mat-error>
        </mat-form-field>
      </mat-dialog-content>
      <app-save-area [isSubmit]="true" [saveText]="data.title" [savingData]="saving()" loadingMessage=""/>
    </form>
  `,
})
export class WorkflowActionDialogComponent implements DialogCloseGuard {
  protected readonly data = inject<WorkflowActionData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<WorkflowActionDialogComponent, boolean>);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    comment: ['', this.data.requiresComment ? [AppValidators.requiredText] : [Validators.maxLength(2000)]],
  });
  protected readonly saving = signal(false);

  canClose = (): boolean => !this.saving();

  protected async submit(formEl: HTMLElement): Promise<void> {
    if (this.saving() || !readyToSubmit(this.form, formEl)) return;
    this.saving.set(true);
    try { if (await this.data.run(this.form.getRawValue().comment.trim())) this.ref.close(true); }
    finally { this.saving.set(false); }
  }
}
