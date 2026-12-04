import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {MatButton} from '@angular/material/button';
import {MatIcon} from '@angular/material/icon';
import {DialogService} from '../../../services/dialog.service';
import {AccountService, PHOTO_MAX_MB, PHOTO_TYPES} from '../../../services/account.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {dateOnly} from '../../../shared/helpers/format';
import {UserAvatarComponent} from '../../../shared/components/user-avatar/user-avatar.component';
import {ChangePasswordComponent} from './change-password/change-password.component';
import {ChangeEmailComponent} from './change-email/change-email.component';
import {MyProfileFormComponent} from './my-profile-form/my-profile-form.component';
import {GENDERS} from '../../../shared/domain/forms/person-fields/person-fields.component';

/** My profile: the photo (change it in place), personal details to read, and the dialogs that change them. */
@Component({
  selector: 'pcw-my-profile-page',
  standalone: true,
  imports: [MatButton, MatIcon, UserAvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-profile.component.html',
  styleUrl: './my-profile.component.scss',
})
export class MyProfileComponent {
  protected readonly access = inject(AccessService);
  private readonly account = inject(AccountService);
  private readonly toast = inject(NotificationService);
  protected readonly profile = this.access.profile;
  protected readonly photoTypes = PHOTO_TYPES.join(',');
  protected readonly maxMb = PHOTO_MAX_MB;

  protected readonly uploading = signal(false);
  private readonly dialog = inject(DialogService);
  protected readonly pendingEmail = computed(() => this.access.session()?.pendingEmail || null);

  /** What the details list shows; blanks read "Not set". */
  protected readonly details = computed(() => {
    const p = this.profile();
    return [
      {label: 'First name', value: p?.firstName}, {label: 'Middle name', value: p?.middleName}, {label: 'Last name', value: p?.lastName},
      {label: 'Email', value: p?.email}, {label: 'Phone', value: p?.phone},
      {label: 'Gender', value: GENDERS.find(g => g.value === p?.gender)?.label}, {label: 'Date of birth', value: p?.dateOfBirth ? dateOnly(p.dateOfBirth) : ''},
    ];
  });

  constructor() { void this.access.ensureLoaded(); }

  protected edit(): void { this.dialog.openModal({component: MyProfileFormComponent, width: '600px'}); }
  protected changePassword(): void { this.dialog.openModal({component: ChangePasswordComponent, width: '460px'}); }
  protected changeEmail(): void { this.dialog.openModal({component: ChangeEmailComponent, width: '460px'}); }

  protected async onPhoto(picker: HTMLInputElement): Promise<void> {
    const file = picker.files?.[0];
    picker.value = '';
    if (!file) return;
    this.uploading.set(true);
    try {
      await this.account.replacePhoto(file);
      this.toast.successSnackbar('Your photo has been updated.');
    } catch (error) {
      this.toast.errorSnackbar((error as Error).message);
    } finally { this.uploading.set(false); }
  }
}
