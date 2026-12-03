import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {FormBuilder} from '@angular/forms';
import {MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../shared/helpers/forms';
import {AppValidators} from '../../../../shared/validators/input-validators';

/** The dialog pattern every form in the app follows: its own component, reactive validators, save area. */
@Component({
  selector: 'pcw-preview-dialog',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-modal-header kicker="PREVIEW" title="Dialog preview" sub="Tab stays inside; Escape closes and restores focus."/>
    <form #nativeForm [formGroup]="form" (ngSubmit)="submit(nativeForm)" novalidate>
      <mat-dialog-content>
        <mat-form-field appearance="outline">
          <mat-label>Phone</mat-label>
          <input matInput formControlName="phone" required/>
          <mat-error>{{ form.controls.phone | fieldError }}</mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Email (optional)</mat-label>
          <input matInput formControlName="email"/>
          <mat-error>{{ form.controls.email | fieldError }}</mat-error>
        </mat-form-field>
      </mat-dialog-content>
      <app-save-area [isSubmit]="true" saveText="Close with value" loadingMessage=""/>
    </form>
  `,
})
export class PreviewDialogComponent {
  private readonly ref = inject(MatDialogRef<PreviewDialogComponent, string>);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    phone: ['', [AppValidators.requiredText, AppValidators.phone]],
    email: ['', AppValidators.email],
  });
  protected submit(formEl: HTMLElement): void { if (readyToSubmit(this.form, formEl)) this.ref.close(this.form.getRawValue().phone); }
}
