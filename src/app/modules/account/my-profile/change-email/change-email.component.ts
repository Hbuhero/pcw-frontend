import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {AbstractControl, FormControl, ValidationErrors, Validators, FormGroup} from '@angular/forms';
import {MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {readyToSubmit} from '../../../../shared/helpers/forms';
import {AccessService} from '../../../../services/access.service';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {NotificationService} from '../../../../services/notification.service';
import {CONFIRM_EMAIL_CHANGE, REQUEST_EMAIL_CHANGE} from '../../../../store/entities/account/account.graphql';

/**
 * Change the sign-in email in two steps: send a code to the new address, then confirm it. A change
 * already waiting for its code (session.pendingEmail) opens straight on the second step.
 * Closes with true once the new address is confirmed.
 */
@Component({
  selector: 'pcw-change-email',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './change-email.component.html',
  styleUrl: './change-email.component.scss',
})
export class ChangeEmailComponent implements DialogCloseGuard {
  private readonly access = inject(AccessService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);
  private readonly ref = inject(MatDialogRef<ChangeEmailComponent, boolean>);

  protected readonly currentEmail = computed(() => this.access.profile()?.email ?? '');
  protected readonly step = signal<'request' | 'confirm'>(this.access.session()?.pendingEmail ? 'confirm' : 'request');
  protected readonly newEmail = new FormControl('', {nonNullable: true,
    validators: [Validators.required, AppValidators.email, control => this.notCurrent(control)]});
  protected readonly code = new FormControl('', {nonNullable: true, validators: [AppValidators.requiredText, Validators.maxLength(8)]});
  /** Gives the <form> its directive: (ngSubmit) and the submitted state mat-error reads. */
  protected readonly form = new FormGroup({newEmail: this.newEmail, code: this.code});
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);
  private readonly requestedFor = signal('');
  protected readonly sentTo = computed(() => this.access.session()?.pendingEmail || this.requestedFor());

  canClose = (): boolean => !this.saving();

  private notCurrent(control: AbstractControl): ValidationErrors | null {
    const value = String(control.value ?? '').trim().toLowerCase();
    return value && value === this.currentEmail().toLowerCase() ? {server: 'That is already your email address'} : null;
  }

  protected async submit(form: HTMLElement): Promise<void> {
    if (this.saving()) return;
    this.serverError.set(null);
    const control = this.step() === 'request' ? this.newEmail : this.code;
    if (!readyToSubmit(control, form)) return;
    this.saving.set(true);
    try {
      if (this.step() === 'request') {
        const email = this.newEmail.value.trim();
        const {message} = await this.api.run(REQUEST_EMAIL_CHANGE, {newEmail: email});
        this.toast.successSnackbar(message); this.requestedFor.set(email); this.step.set('confirm');
      } else {
        const {message} = await this.api.run(CONFIRM_EMAIL_CHANGE, {otp: this.code.value.trim()});
        this.toast.successSnackbar(message); await this.access.refresh(); this.ref.close(true);
      }
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }

  /** Back to the first step, to send the code to a different address. */
  protected restart(): void { this.step.set('request'); this.code.reset(); this.serverError.set(null); }
}
