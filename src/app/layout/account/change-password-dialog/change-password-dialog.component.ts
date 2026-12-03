import {ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {DialogComponent, InputComponent, ModalHeaderComponent, SaveAreaComponent} from '../../../shared/ui';
import {AccountService} from '../../../services/account.service';
import {NotificationService} from '../../../services/notification.service';

/** Mirrors the server's StrongPasswordValidator, so people see the rules before they submit. */
const RULES: Array<{label: string; test: (value: string) => boolean}> = [
  {label: 'At least 8 characters', test: value => value.length >= 8},
  {label: 'An uppercase and a lowercase letter', test: value => /[A-Z]/.test(value) && /[a-z]/.test(value)},
  {label: 'A number', test: value => /\d/.test(value)},
  {label: 'A special character', test: value => /[^A-Za-z0-9]/.test(value)},
];

@Component({
  selector: 'pcw-change-password-dialog',
  standalone: true,
  imports: [FormsModule, DialogComponent, ModalHeaderComponent, InputComponent, SaveAreaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './change-password-dialog.component.html',
  styleUrl: './change-password-dialog.component.scss',
})
export class ChangePasswordDialogComponent {
  private readonly account = inject(AccountService);
  private readonly toast = inject(NotificationService);
  readonly open = input(false);
  readonly close = output<void>();

  protected readonly rules = RULES;
  protected readonly current = signal('');
  protected readonly next = signal('');
  protected readonly confirm = signal('');
  protected readonly touched = signal(false);
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);
  protected readonly strong = computed(() => RULES.every(rule => rule.test(this.next())));

  constructor() {
    // Never keep passwords in memory between openings.
    effect(() => { if (!this.open()) this.reset(); });
  }

  protected async submit(): Promise<void> {
    if (this.saving()) return;
    this.touched.set(true);
    this.serverError.set(null);
    if (!this.current() || !this.strong() || this.confirm() !== this.next()) return;
    this.saving.set(true);
    try {
      const message = await this.account.changePassword(this.current(), this.next(), this.confirm());
      this.toast.successSnackbar(message);
      this.close.emit();
    } catch (error) {
      this.serverError.set((error as Error).message);
    } finally { this.saving.set(false); }
  }

  private reset(): void {
    this.current.set(''); this.next.set(''); this.confirm.set('');
    this.touched.set(false); this.serverError.set(null);
  }
}
