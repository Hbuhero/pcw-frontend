import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {ButtonComponent, InputComponent} from '../shared/ui';
import {ApiService, errorMessage} from '../services/api.service';
import {SET_PASSWORD} from '../store/entities/account/account.graphql';
import {GUEST_FORM_STYLES, GuestCardComponent} from './guest-card.component';

/**
 * /auth/set-password/:token — the link in both the password-reset email and the invitation email
 * (PASSWORD_RESET_PATH in the backend), so it also activates an invited account. Strength rules
 * live in the backend (the minimum length is a runtime setting); its message is shown as-is.
 */
@Component({
  selector: 'pcw-set-password-page',
  standalone: true,
  imports: [FormsModule, RouterLink, InputComponent, ButtonComponent, GuestCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <pcw-guest-card title="Choose your password" sub="You'll use it with your email to sign in.">
      @if (done()) {
        <div class="body">
          <p class="done" role="status">{{ done() }}</p>
          <a routerLink="/login" class="link">Sign in</a>
        </div>
      } @else {
        <form (ngSubmit)="submit()" novalidate>
          <div class="fields">
            <ea-input label="New password" type="password" icon="lock" name="newPassword" autocomplete="new-password" [required]="true"
                      hint="Mix upper- and lower-case letters, a digit and a symbol. Avoid one you use elsewhere."
                      [disabled]="busy()" [(ngModel)]="password" [error]="submitted() && !password() ? 'Enter a new password.' : null"/>
            <ea-input label="Repeat new password" type="password" icon="lock" name="confirmPassword" autocomplete="new-password" [required]="true"
                      [disabled]="busy()" [(ngModel)]="confirm"
                      [error]="submitted() && confirm() !== password() ? 'The two passwords are different.' : null"/>
          </div>
          @if (error()) { <p class="server-error" role="alert">{{ error() }}</p> }
          <ea-button type="submit" [block]="true" [busy]="busy()">Save password</ea-button>
          <div class="foot">Link expired? <a routerLink="/auth/forgot-password">Ask for a new one</a></div>
        </form>
      }
    </pcw-guest-card>
  `,
  styles: [GUEST_FORM_STYLES, `:host { display: contents; } .link { text-align: center; }`],
})
export class SetPasswordPage {
  private readonly api = inject(ApiService);
  private readonly token = inject(ActivatedRoute).snapshot.paramMap.get('token') ?? '';
  protected readonly password = signal(''); protected readonly confirm = signal('');
  protected readonly busy = signal(false); protected readonly submitted = signal(false);
  protected readonly error = signal<string | null>(null); protected readonly done = signal<string | null>(null);

  protected async submit(): Promise<void> {
    this.submitted.set(true); this.error.set(null);
    if (!this.password() || this.confirm() !== this.password() || this.busy()) return;
    this.busy.set(true);
    try {
      const {message} = await this.api.run(SET_PASSWORD, {input: {token: this.token, newPassword: this.password(), confirmPassword: this.confirm()}});
      this.done.set(message || 'Your password is set. You can sign in now.');
    } catch (e) { this.error.set(errorMessage(e)); } finally { this.busy.set(false); }
  }
}
