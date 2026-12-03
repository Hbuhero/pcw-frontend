import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder} from '@angular/forms';
import {MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {readyToSubmit, trimmed} from '../../../../shared/helpers/forms';
import {SelectOption} from '../../../../shared/interfaces/data.interfaces';
import {AccountService} from '../../../../services/account.service';
import {AccessService} from '../../../../services/access.service';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {NotificationService} from '../../../../services/notification.service';

export type Gender = 'MALE' | 'FEMALE';
export const GENDERS: SelectOption<Gender>[] = [{value: 'MALE', label: 'Male'}, {value: 'FEMALE', label: 'Female'}];

/**
 * Edit my personal details. Opens filled from the saved profile, so a cancelled edit never comes
 * back; email changes through its own dialog. Closes with true once saved.
 */
@Component({
  selector: 'pcw-my-profile-form',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-profile-form.component.html',
})
export class MyProfileFormComponent implements DialogCloseGuard {
  private readonly account = inject(AccountService);
  private readonly toast = inject(NotificationService);
  private readonly ref = inject(MatDialogRef<MyProfileFormComponent, boolean>);
  private readonly profile = inject(AccessService).profile();

  protected readonly genders = GENDERS;
  protected readonly form = inject(FormBuilder).nonNullable.group({
    firstName: [this.profile?.firstName ?? '', AppValidators.requiredText],
    middleName: [this.profile?.middleName ?? ''],
    lastName: [this.profile?.lastName ?? '', AppValidators.requiredText],
    phone: [this.profile?.phone ?? '', AppValidators.phone],
    gender: [(this.profile?.gender as Gender | null) ?? null as Gender | null],
    dateOfBirth: [this.profile?.dateOfBirth ?? ''],
  });
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  protected async save(form: HTMLElement): Promise<void> {
    if (this.saving()) return;
    this.serverError.set(null);
    if (!readyToSubmit(this.form, form)) return;
    const value = trimmed(this.form.getRawValue());
    this.saving.set(true);
    try {
      await this.account.updateProfile({...value, dateOfBirth: value.dateOfBirth || null});
      this.toast.successSnackbar('Your profile has been updated.');
      this.ref.close(true);
    } catch (error) {
      this.serverError.set((error as Error).message);
    } finally { this.saving.set(false); }
  }
}
