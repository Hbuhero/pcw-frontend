import {ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {DialogComponent, InputComponent, ModalHeaderComponent, SaveAreaComponent} from '../../../shared/ui';
import {AccountService} from '../../data/account.service';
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
  template: `
    <ea-dialog [open]="open()" [width]="460" ariaLabel="Change password" [dismissable]="!saving()" (close)="close.emit()">
      <ea-modal-header title="Change password" sub="Other devices signed in to your account will be signed out." (close)="close.emit()"/>
      <form (ngSubmit)="submit()" novalidate>
        <div class="body">
        <ea-input label="Current password" type="password" name="current" autocomplete="current-password" [required]="true"
                  [disabled]="saving()" [(ngModel)]="current" [error]="touched() && !current() ? 'Enter your current password.' : null"/>
        <ea-input label="New password" type="password" name="new" autocomplete="new-password" [required]="true"
                  [disabled]="saving()" [(ngModel)]="next" [error]="touched() && !strong() ? 'The new password does not meet every rule below.' : null"/>
        <ul class="rules" aria-label="Password rules">
          @for (rule of rules; track rule.label) {
            <li [class.met]="rule.test(next())">{{ rule.label }}</li>
          }
        </ul>
        <ea-input label="Confirm new password" type="password" name="confirm" autocomplete="new-password" [required]="true"
                  [disabled]="saving()" [(ngModel)]="confirm" [error]="touched() && confirm() !== next() ? 'The passwords do not match.' : null"/>
        @if (serverError()) { <p class="server-error" role="alert">{{ serverError() }}</p> }
        </div>
        <!-- Inside the form so Enter in any field submits; ngSubmit is the single save path. -->
        <ea-save-area type="submit" saveText="Change password" cancelText="Cancel" [saving]="saving()" (cancel)="close.emit()"/>
      </form>
    </ea-dialog>
  `,
  styles: [`
    .body { display:flex; flex-direction:column; gap:16px; padding:20px 24px; }
    .rules { margin:-8px 0 0; padding:0; list-style:none; display:grid; gap:4px; font-size:12px; line-height:18px; color:var(--color-text-secondary); }
    .rules li::before { content:'○'; display:inline-block; width:16px; }
    .rules li.met { color:var(--color-success); } .rules li.met::before { content:'✓'; }
    .server-error { margin:0; color:var(--color-danger); font-size:14px; }
  `],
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
