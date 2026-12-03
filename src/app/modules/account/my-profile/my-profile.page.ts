import {ChangeDetectionStrategy, Component, effect, inject, signal, untracked} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ButtonComponent, InputComponent, SelectComponent, SelectOption} from '../../../shared/ui';
import {AccountService, PHOTO_MAX_MB, PHOTO_TYPES} from '../../../services/account.service';
import {PcwAccessService, PcwProfile} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {UserAvatarComponent} from '../../../layout/account/user-avatar.component';
import {ChangePasswordDialogComponent} from '../../../layout/account/change-password-dialog.component';

type Gender = 'MALE' | 'FEMALE';

@Component({
  selector: 'pcw-my-profile-page',
  standalone: true,
  imports: [FormsModule, ButtonComponent, InputComponent, SelectComponent, UserAvatarComponent, ChangePasswordDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card photo-card" aria-labelledby="photo-heading">
      <pcw-user-avatar [size]="96"/>
      <div class="photo-copy">
        <h2 id="photo-heading">{{ access.displayName() }}</h2>
        <p>{{ profile()?.email }}</p>
        <div class="photo-actions">
          <ea-button variant="secondary" size="md" icon="camera" [busy]="uploading()" (pressed)="picker.click()">
            {{ uploading() ? 'Uploading…' : (profile()?.photo ? 'Change photo' : 'Add photo') }}
          </ea-button>
          @if (profile()?.hasPassword) {
            <ea-button variant="ghost" size="md" icon="lock" (pressed)="passwordOpen.set(true)">Change password</ea-button>
          }
        </div>
        <span class="hint">PNG, JPEG or WebP, up to {{ maxMb }} MB.</span>
        <input #picker type="file" hidden [accept]="photoTypes" (change)="onPhoto(picker)"/>
      </div>
    </section>

    <form class="card" (ngSubmit)="save()" novalidate aria-labelledby="details-heading">
      <h2 id="details-heading">Personal details</h2>
      <div class="grid">
        <ea-input label="First name" name="firstName" autocomplete="given-name" [required]="true" [disabled]="saving()"
                  [(ngModel)]="firstName" [error]="touched() && !firstName().trim() ? 'Enter your first name.' : null"/>
        <ea-input label="Middle name" name="middleName" autocomplete="additional-name" [disabled]="saving()" [(ngModel)]="middleName"/>
        <ea-input label="Last name" name="lastName" autocomplete="family-name" [required]="true" [disabled]="saving()"
                  [(ngModel)]="lastName" [error]="touched() && !lastName().trim() ? 'Enter your last name.' : null"/>
        <ea-input label="Email" name="email" type="email" [readonly]="true" [ngModel]="profile()?.email"
                  hint="Ask an administrator to change your sign-in email."/>
        <ea-input label="Phone" name="phone" type="tel" autocomplete="tel" [disabled]="saving()" [(ngModel)]="phone"/>
        <ea-select label="Gender" name="gender" placeholder="Not specified" [options]="genders" [disabled]="saving()" [(ngModel)]="gender"/>
        <ea-input label="Date of birth" name="dateOfBirth" type="date" autocomplete="bday" [disabled]="saving()" [(ngModel)]="dateOfBirth"/>
      </div>
      @if (serverError()) { <p class="server-error" role="alert">{{ serverError() }}</p> }
      <div class="actions">
        <ea-button variant="secondary" [disabled]="saving() || !dirty()" (pressed)="fill(profile())">Discard changes</ea-button>
        <ea-button type="submit" [busy]="saving()" [disabled]="!dirty()">Save changes</ea-button>
      </div>
    </form>

    <pcw-change-password-dialog [open]="passwordOpen()" (close)="passwordOpen.set(false)"/>
  `,
  styles: [`
    :host { display:grid; gap:24px; max-width:880px; }
    .card { padding:24px; border:1px solid var(--color-border); border-radius:12px; background:var(--color-surface); }
    .photo-card { display:flex; align-items:center; gap:24px; }
    .photo-copy { display:grid; gap:6px; min-width:0; } h2 { margin:0; font-size:18px; font-weight:600; }
    .photo-copy p { margin:0; color:var(--color-text-secondary); overflow-wrap:anywhere; }
    .photo-actions { display:flex; flex-wrap:wrap; gap:8px; margin-top:6px; } .hint { font-size:12px; color:var(--color-text-muted); }
    form h2 { margin-bottom:20px; }
    .grid { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:16px 20px; }
    .actions { display:flex; justify-content:flex-end; gap:12px; margin-top:24px; }
    .server-error { margin:16px 0 0; color:var(--color-danger); font-size:14px; }
    @media(max-width:767px) { .photo-card { flex-direction:column; align-items:flex-start; } .grid { grid-template-columns:minmax(0, 1fr); }
      .actions { flex-direction:column-reverse; } }
  `],
})
export class MyProfilePage {
  protected readonly access = inject(PcwAccessService);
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

  private filledFrom: PcwProfile | null = null;

  protected fill(profile: PcwProfile | null): void {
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

  private dirtyAgainst(profile: PcwProfile): boolean {
    return this.firstName() !== profile.firstName || this.middleName() !== profile.middleName || this.lastName() !== profile.lastName
      || this.phone() !== profile.phone || (this.gender() ?? null) !== (profile.gender || null) || this.dateOfBirth() !== (profile.dateOfBirth ?? '');
  }
}
