import {ChangeDetectionStrategy, Component, effect, inject, signal, untracked} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ButtonComponent, InputComponent, SelectComponent, SelectOption} from '../../../shared/ui';
import {AccountService, PHOTO_MAX_MB, PHOTO_TYPES} from '../../../services/account.service';
import {AccessService, Profile} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {UserAvatarComponent} from '../../../layout/account/user-avatar/user-avatar.component';
import {ChangePasswordDialogComponent} from '../../../layout/account/change-password-dialog/change-password-dialog.component';

type Gender = 'MALE' | 'FEMALE';

@Component({
  selector: 'pcw-my-profile-page',
  standalone: true,
  imports: [FormsModule, ButtonComponent, InputComponent, SelectComponent, UserAvatarComponent, ChangePasswordDialogComponent],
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
  protected readonly genders: SelectOption<Gender | null>[] = [{value: 'MALE', label: 'Male'}, {value: 'FEMALE', label: 'Female'}];

  protected readonly firstName = signal(''); protected readonly middleName = signal(''); protected readonly lastName = signal('');
  protected readonly phone = signal(''); protected readonly gender = signal<Gender | null>(null); protected readonly dateOfBirth = signal('');
  protected readonly touched = signal(false); protected readonly saving = signal(false); protected readonly uploading = signal(false);
  protected readonly serverError = signal<string | null>(null); protected readonly passwordOpen = signal(false);

  constructor() {
    void this.access.ensureLoaded();
    // Fill when the profile arrives or changes (e.g. after a save), unless the person has unsaved edits.
    effect(() => {
      const profile = this.profile();
      untracked(() => { if (profile && (!this.filledFrom || !this.dirtyAgainst(this.filledFrom))) this.fill(profile); });
    });
  }

  protected dirty(): boolean { const profile = this.profile(); return !!profile && this.dirtyAgainst(profile); }

  private filledFrom: Profile | null = null;

  protected fill(profile: Profile | null): void {
    this.filledFrom = profile;
    this.firstName.set(profile?.firstName ?? ''); this.middleName.set(profile?.middleName ?? ''); this.lastName.set(profile?.lastName ?? '');
    this.phone.set(profile?.phone ?? ''); this.gender.set((profile?.gender as Gender) || null); this.dateOfBirth.set(profile?.dateOfBirth ?? '');
    this.touched.set(false); this.serverError.set(null);
  }

  protected async save(): Promise<void> {
    if (this.saving() || !this.dirty()) return;
    this.touched.set(true); this.serverError.set(null);
    if (!this.firstName().trim() || !this.lastName().trim()) return;
    this.saving.set(true);
    try {
      await this.account.updateProfile({
        firstName: this.firstName().trim(), middleName: this.middleName().trim(), lastName: this.lastName().trim(),
        phone: this.phone().trim(), gender: this.gender(), dateOfBirth: this.dateOfBirth() || null,
      });
      this.toast.successSnackbar('Your profile has been updated.');
    } catch (error) {
      this.serverError.set((error as Error).message);
    } finally { this.saving.set(false); }
  }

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

  private dirtyAgainst(profile: Profile): boolean {
    return this.firstName() !== profile.firstName || this.middleName() !== profile.middleName || this.lastName() !== profile.lastName
      || this.phone() !== profile.phone || (this.gender() ?? null) !== (profile.gender || null) || this.dateOfBirth() !== (profile.dateOfBirth ?? '');
  }
}
