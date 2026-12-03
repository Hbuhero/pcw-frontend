import {ChangeDetectionStrategy, Component, effect, inject, input, output, signal, untracked} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {DialogComponent, InputComponent, ModalHeaderComponent, SaveAreaComponent, SelectComponent, SelectOption} from '../../../../shared/ui';
import {AccountService} from '../../../../services/account.service';
import {AccessService} from '../../../../services/access.service';
import {NotificationService} from '../../../../services/notification.service';

export type Gender = 'MALE' | 'FEMALE';
export const GENDERS: SelectOption<Gender | null>[] = [{value: 'MALE', label: 'Male'}, {value: 'FEMALE', label: 'Female'}];
const blank = () => ({firstName: '', middleName: '', lastName: '', phone: '', gender: null as Gender | null, dateOfBirth: ''});

/** Edit my personal details. Opens filled from the current profile; email changes through its own dialog. */
@Component({
  selector: 'pcw-my-profile-form',
  standalone: true,
  imports: [FormsModule, DialogComponent, InputComponent, ModalHeaderComponent, SaveAreaComponent, SelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-profile-form.component.html',
  styleUrl: './my-profile-form.component.scss',
})
export class MyProfileFormComponent {
  private readonly access = inject(AccessService);
  private readonly account = inject(AccountService);
  private readonly toast = inject(NotificationService);
  readonly open = input(false);
  readonly close = output<void>();

  protected readonly genders = GENDERS;
  protected readonly saving = signal(false);
  protected readonly touched = signal(false);
  protected readonly serverError = signal<string | null>(null);
  protected form = blank();

  constructor() {
    // Each opening starts from the saved profile, so a cancelled edit never comes back.
    effect(() => { if (this.open()) untracked(() => this.fill()); });
  }

  private fill(): void {
    const p = this.access.profile();
    this.form = {firstName: p?.firstName ?? '', middleName: p?.middleName ?? '', lastName: p?.lastName ?? '', phone: p?.phone ?? '',
      gender: (p?.gender as Gender) || null, dateOfBirth: p?.dateOfBirth ?? ''};
    this.touched.set(false); this.serverError.set(null);
  }

  protected async save(): Promise<void> {
    if (this.saving()) return;
    this.touched.set(true); this.serverError.set(null);
    const f = this.form;
    if (!f.firstName.trim() || !f.lastName.trim()) return;
    this.saving.set(true);
    try {
      await this.account.updateProfile({firstName: f.firstName.trim(), middleName: f.middleName.trim(), lastName: f.lastName.trim(),
        phone: f.phone.trim(), gender: f.gender, dateOfBirth: f.dateOfBirth || null});
      this.toast.successSnackbar('Your profile has been updated.'); this.close.emit();
    } catch (error) {
      this.serverError.set((error as Error).message);
    } finally { this.saving.set(false); }
  }
}
