import {Component, inject, OnInit} from '@angular/core';
import {FormGroup} from '@angular/forms';
import {MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {SharedModule} from '../../../../shared/shared.module';
import {DynamicFormService} from '../../../../shared/components/dynamic-forms-components/dynamic-form.service';
import {FieldConfig} from '../../../../shared/components/dynamic-forms-components/field.interface';
import {AccountService} from '../../../../services/account.service';
import {AuthService} from '../../../../services/auth.service';
import {NotificationService} from '../../../../services/notification.service';
import {PersonDetails, personDetailsFields, toPersonDetails} from '../../../../store/entities/user/user.model';

/**
 * Edit my personal details, with the same fields an administrator edits. Opens filled from the saved
 * profile, so a cancelled edit never comes back; email changes through its own dialog.
 */
@Component({
  selector: 'my-profile-form',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './my-profile-form.component.html',
})
export class MyProfileFormComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<MyProfileFormComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly account = inject(AccountService);
  private readonly auth = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  saveLoading = false;
  form!: FormGroup;
  fields: FieldConfig[] = personDetailsFields();
  title = 'Edit My Details';

  ngOnInit(): void {
    const profile = this.auth.getLoggedUser().profile;
    this.form = this.dynamicFormService.createControl(this.fields, {
      firstName: profile?.firstName ?? '', middleName: profile?.middleName ?? '', lastName: profile?.lastName ?? '',
      phone: profile?.phone ?? '', gender: profile?.gender ?? null, dateOfBirth: profile?.dateOfBirth ?? null,
    });
  }

  /** The account service keeps the signed-in profile current, so the page updates as soon as this saves. */
  async submitForm(value: PersonDetails): Promise<void> {
    this.saveLoading = true;
    try {
      await this.account.updateProfile(toPersonDetails(value));
      this.notificationService.successMessage('Your profile has been updated.');
    } catch (error) {
      this.notificationService.errorMessage((error as Error).message);
    } finally {
      this.saveLoading = false;
    }
  }

  closeModal(): void {
    this.dialogRef.close();
  }
}
