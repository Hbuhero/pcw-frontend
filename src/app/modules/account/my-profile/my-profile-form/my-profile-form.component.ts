import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder} from '@angular/forms';
import {MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../shared/helpers/forms';
import {PersonFieldsComponent, personDetailsForm, personDetailsValue} from '../../../../shared/domain/forms/person-fields/person-fields.component';
import {AccountService} from '../../../../services/account.service';
import {AccessService} from '../../../../services/access.service';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {NotificationService} from '../../../../services/notification.service';

/**
 * Edit my personal details. Opens filled from the saved profile, so a cancelled edit never comes
 * back; email changes through its own dialog. Closes with true once saved.
 */
@Component({
  selector: 'pcw-my-profile-form',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS, PersonFieldsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-profile-form.component.html',
})
export class MyProfileFormComponent implements DialogCloseGuard {
  private readonly account = inject(AccountService);
  private readonly toast = inject(NotificationService);
  private readonly ref = inject(MatDialogRef<MyProfileFormComponent, boolean>);
  protected readonly form = personDetailsForm(inject(FormBuilder), inject(AccessService).profile());
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  protected async save(form: HTMLElement): Promise<void> {
    if (this.saving()) return;
    this.serverError.set(null);
    if (!readyToSubmit(this.form, form)) return;
    this.saving.set(true);
    try {
      await this.account.updateProfile(personDetailsValue(this.form));
      this.toast.successSnackbar('Your profile has been updated.');
      this.ref.close(true);
    } catch (error) {
      this.serverError.set((error as Error).message);
    } finally { this.saving.set(false); }
  }
}
