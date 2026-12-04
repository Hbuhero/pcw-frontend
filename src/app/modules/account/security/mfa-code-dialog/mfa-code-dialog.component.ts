import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormControl, Validators, FormGroup} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../shared/helpers/forms';
import {GraphqlService} from '../../../../services/graphql.service';
import {firstResult} from '../../../../store/base.entity';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {NotificationService} from '../../../../services/notification.service';
import {DISABLE_MFA, REGENERATE_MFA_RECOVERY_CODES} from '../../../../store/entities/account/account.graphql';

export type MfaCodeAction = 'disable' | 'regenerate';

/** What the dialog closes with: true after turning MFA off, the new codes after regenerating. */
export type MfaCodeResult = true | string[];

/** Confirms a two-factor change with a code from the authenticator app. */
@Component({
  selector: 'pcw-mfa-code-dialog',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './mfa-code-dialog.component.html',
})
export class MfaCodeDialogComponent implements DialogCloseGuard {
  protected readonly action = inject<MfaCodeAction>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<MfaCodeDialogComponent, MfaCodeResult>);
  private readonly graphqlService = inject(GraphqlService);
  private readonly toast = inject(NotificationService);

  protected readonly otp = new FormControl('', {nonNullable: true, validators: [Validators.required, Validators.pattern(/^\s*\d{6,8}\s*$/)]});

  /** Gives the <form> its directive: (ngSubmit) and the submitted state mat-error reads. */

  protected readonly form = new FormGroup({otp: this.otp});
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  protected async submit(form: HTMLElement): Promise<void> {
    if (this.saving() || !readyToSubmit(this.otp, form)) return;
    this.saving.set(true); this.serverError.set(null);
    try {
      const mutation = this.action === 'disable' ? DISABLE_MFA : REGENERATE_MFA_RECOVERY_CODES;
      const response: any = await this.graphqlService.mutate({mutation, variables: {otp: this.otp.value.trim()}});
      const result = firstResult<{recoveryCodes: string[]}>(response?.data);
      if (!result?.status) { this.serverError.set(result?.message ?? 'That code was not accepted.'); return; }
      if (this.action === 'disable') {
        this.toast.successMessage(result.message ?? '', undefined, undefined, false);
        this.ref.close(true);
      } else {
        this.ref.close(result.data?.recoveryCodes ?? []);
      }
    } finally { this.saving.set(false); }
  }
}
