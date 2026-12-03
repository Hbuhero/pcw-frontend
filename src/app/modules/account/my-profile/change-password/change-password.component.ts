import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {FormBuilder, Validators} from '@angular/forms';
import {MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {readyToSubmit} from '../../../../shared/helpers/forms';
import {AccountService} from '../../../../services/account.service';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {NotificationService} from '../../../../services/notification.service';

/** The parts of the backend's password rule, ticked off live as the person types. */
const RULES: Array<{label: string; test: (value: string) => boolean}> = [
  {label: 'At least 8 characters', test: value => value.length >= 8},
  {label: 'An uppercase and a lowercase letter', test: value => /[A-Z]/.test(value) && /[a-z]/.test(value)},
  {label: 'A number', test: value => /\d/.test(value)},
  {label: 'A special character', test: value => /[^A-Za-z0-9]/.test(value)},
];

/** Change my password. Open with `dialog.open({component: ChangePasswordComponent, width: '460px'})`; closes with true once changed. */
@Component({
  selector: 'pcw-change-password',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './change-password.component.html',
  styleUrl: './change-password.component.scss',
})
export class ChangePasswordComponent implements DialogCloseGuard {
  private readonly account = inject(AccountService);
  private readonly toast = inject(NotificationService);
  private readonly ref = inject(MatDialogRef<ChangePasswordComponent, boolean>);

  protected readonly rules = RULES;
  protected readonly form = inject(FormBuilder).nonNullable.group({
    current: ['', Validators.required],
    next: ['', [Validators.required, AppValidators.password]],
    confirm: ['', Validators.required],
  }, {validators: AppValidators.passwordMatch('next', 'confirm')});
  protected readonly next = toSignal(this.form.controls.next.valueChanges, {initialValue: ''});
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  protected async submit(form: HTMLElement): Promise<void> {
    if (this.saving()) return;
    this.serverError.set(null);
    if (!readyToSubmit(this.form, form)) return;
    const {current, next, confirm} = this.form.getRawValue();
    this.saving.set(true);
    try {
      this.toast.successSnackbar(await this.account.changePassword(current, next, confirm));
      this.ref.close(true);
    } catch (error) {
      this.serverError.set((error as Error).message);
    } finally { this.saving.set(false); }
  }
}
