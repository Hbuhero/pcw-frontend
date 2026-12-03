import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {readyToSubmit, trimmed} from '../../../../shared/helpers/forms';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {NotificationService} from '../../../../services/notification.service';
import {CREATE_USER} from '../../../../store/entities/user-management/users.graphql';
import {RoleChoice} from '../../user.model';

/** Invite a person: a side sheet opened from the users list with the roles to offer. Closes with true once invited. */
@Component({
  selector: 'pcw-invite-user',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './invite-user.component.html',
  styleUrl: './invite-user.component.scss',
})
export class InviteUserComponent implements DialogCloseGuard {
  protected readonly roles = inject<RoleChoice[]>(MAT_DIALOG_DATA) ?? [];
  private readonly ref = inject(MatDialogRef<InviteUserComponent, boolean>);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    firstName: ['', AppValidators.requiredText],
    middleName: [''],
    lastName: ['', AppValidators.requiredText],
    email: ['', [Validators.required, AppValidators.email]],
    phone: ['', AppValidators.phone],
    roleUids: [[] as string[]],
    sendInvitation: [true],
  });
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  protected async invite(form: HTMLElement): Promise<void> {
    if (this.saving()) return;
    this.serverError.set(null);
    if (!readyToSubmit(this.form, form)) return;
    const v = trimmed(this.form.getRawValue());
    this.saving.set(true);
    try {
      const {message} = await this.api.run(CREATE_USER, {input: {...v, middleName: v.middleName || null, phone: v.phone || null}});
      this.toast.successSnackbar(message);
      this.ref.close(true);
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }
}
