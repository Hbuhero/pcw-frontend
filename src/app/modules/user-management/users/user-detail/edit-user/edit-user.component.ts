import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../../shared/helpers/forms';
import {PersonFieldsComponent, personDetailsForm, personDetailsValue} from '../../../../../shared/domain/forms/person-fields/person-fields.component';
import {ApiService, errorMessage} from '../../../../../services/api.service';
import {DialogCloseGuard} from '../../../../../services/dialog.service';
import {NotificationService} from '../../../../../services/notification.service';
import {UPDATE_USER} from '../../../../../store/entities/user-management/users.graphql';
import {UserDetail} from '../../../user.model';

/** An administrator edits a person's details: a side sheet opened with the user. Closes with true once saved. */
@Component({
  selector: 'pcw-edit-user',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS, PersonFieldsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './edit-user.component.html',
})
export class EditUserComponent implements DialogCloseGuard {
  private readonly user = inject<UserDetail>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<EditUserComponent, boolean>);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);

  protected readonly form = personDetailsForm(inject(FormBuilder), this.user);
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  protected async save(form: HTMLElement): Promise<void> {
    if (this.saving() || !readyToSubmit(this.form, form)) return;
    this.saving.set(true); this.serverError.set(null);
    try {
      const {message} = await this.api.run(UPDATE_USER, {input: {uid: this.user.uid, ...personDetailsValue(this.form)}});
      this.toast.successSnackbar(message);
      this.ref.close(true);
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }
}
