import {ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {DialogComponent, InputComponent, ModalHeaderComponent, SaveAreaComponent} from '../../../../shared/ui';
import {AccessService} from '../../../../services/access.service';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {NotificationService} from '../../../../services/notification.service';
import {CONFIRM_EMAIL_CHANGE, REQUEST_EMAIL_CHANGE} from '../../../../store/entities/account/account.graphql';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Change the sign-in email in two steps: send a code to the new address, then confirm it. A change
 * already waiting for its code (session.pendingEmail) opens straight on the second step.
 */
@Component({
  selector: 'pcw-change-email',
  standalone: true,
  imports: [FormsModule, DialogComponent, InputComponent, ModalHeaderComponent, SaveAreaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './change-email.component.html',
  styleUrl: './change-email.component.scss',
})
export class ChangeEmailComponent {
  private readonly access = inject(AccessService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);
  readonly open = input(false);
  readonly close = output<void>();

  protected readonly currentEmail = computed(() => this.access.profile()?.email ?? '');
  protected readonly step = signal<'request' | 'confirm'>('request');
  protected readonly newEmail = signal('');
  protected readonly code = signal('');
  protected readonly touched = signal(false);
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);
  protected readonly sentTo = computed(() => this.access.session()?.pendingEmail || this.newEmail().trim());

  constructor() {
    effect(() => {
      const open = this.open();
      untracked(() => {
        this.newEmail.set(''); this.code.set(''); this.touched.set(false); this.serverError.set(null);
        this.step.set(open && this.access.session()?.pendingEmail ? 'confirm' : 'request');
      });
    });
  }

  protected emailError(): string | null {
    if (!this.touched()) return null;
    const value = this.newEmail().trim();
    if (!EMAIL.test(value)) return 'Enter an email address.';
    return value.toLowerCase() === this.currentEmail().toLowerCase() ? 'That is already your email address.' : null;
  }

  protected async submit(): Promise<void> {
    if (this.saving()) return;
    this.touched.set(true); this.serverError.set(null);
    if (this.step() === 'request' ? this.emailError() : !this.code().trim()) return;
    this.saving.set(true);
    try {
      if (this.step() === 'request') {
        const {message} = await this.api.run(REQUEST_EMAIL_CHANGE, {newEmail: this.newEmail().trim()});
        this.toast.successSnackbar(message); this.step.set('confirm'); this.touched.set(false);
      } else {
        const {message} = await this.api.run(CONFIRM_EMAIL_CHANGE, {otp: this.code().trim()});
        this.toast.successSnackbar(message); await this.access.refresh(); this.close.emit();
      }
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }

  /** Back to the first step, to send the code to a different address. */
  protected restart(): void { this.step.set('request'); this.code.set(''); this.touched.set(false); this.serverError.set(null); }
}
