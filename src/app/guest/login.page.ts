import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {Router, RouterLink} from '@angular/router';
import {ButtonComponent, InputComponent} from '../shared/ui';
import {AuthService} from '../services/auth.service';
import {ApiService} from '../services/api.service';
import {InactivityTimerService} from '../services/inactivity-timer.service';
import {focusFirstInvalid} from '../shared/ui/forms/validation-summary.component';
import {SIGN_IN_PROVIDERS} from '../store/entities/account/account.graphql';
import {GUEST_FORM_STYLES, GuestCardComponent} from './guest-card.component';

/** Login code 8014: the account has two-factor sign-in, so the token request needs the code too. */
const OTP_REQUIRED = 8014;

@Component({
  selector: 'ea-login-page',
  standalone: true,
  imports: [FormsModule, RouterLink, InputComponent, ButtonComponent, GuestCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <pcw-guest-card title="Sign in to your desk" sub="Use your staff account. Your role loads after sign-in.">
      <form #nativeForm (ngSubmit)="submit(nativeForm)" [attr.aria-busy]="busy()" novalidate>
        <div class="fields">
          <ea-input label="Username or official email" icon="user" name="username" autocomplete="username"
                    [required]="true" [disabled]="busy()" [(ngModel)]="username" [error]="userError()" (blurred)="touched.set(true)"/>
          <ea-input label="Password" icon="lock" name="password" autocomplete="current-password"
                    type="password" [required]="true" [disabled]="busy()" [(ngModel)]="password" [error]="passError()"/>
          @if (needsOtp()) {
            <ea-input label="Two-factor code" icon="lock" name="otp" autocomplete="one-time-code"
                      hint="From your authenticator app, or one of your recovery codes."
                      [required]="true" [disabled]="busy()" [(ngModel)]="otp"/>
          }
        </div>
        @if (directory()) { <p class="hint">Directory (LDAP) accounts sign in here with their directory username and password.</p> }
        @if (serverError()) { <p class="server-error" role="alert">{{ serverError() }}</p> }
        <ea-button type="submit" [block]="true" [busy]="busy()">{{ busy() ? 'Signing in…' : 'Sign in' }}</ea-button>
        <div class="foot"><a routerLink="/auth/forgot-password">Forgotten your password?</a></div>
      </form>
    </pcw-guest-card>
  `,
  styles: [GUEST_FORM_STYLES, `:host { display: contents; }`],
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly inactivity = inject(InactivityTimerService);

  protected username = '';
  protected password = '';
  protected otp = '';
  protected readonly busy = signal(false);
  protected readonly touched = signal(false);
  protected readonly submitted = signal(false);
  protected readonly serverError = signal<string | null>(null);
  protected readonly needsOtp = signal(false);
  private readonly providers = signal<Array<{key: string; label: string}>>([]);
  protected readonly directory = computed(() => this.providers().some(provider => /ldap|directory/i.test(provider.key)));

  constructor() {
    // Optional: only changes a hint, so a failure is silent.
    this.api.list<{key: string; label: string}>(SIGN_IN_PROVIDERS).then(list => this.providers.set(list), () => undefined);
  }

  protected userError(): string | null {
    return (this.submitted() || this.touched()) && !this.username.trim() ? 'Enter your username or official email.' : null;
  }

  protected passError(): string | null {
    return this.submitted() && !this.password ? 'Enter your password.' : null;
  }

  protected async submit(nativeForm: HTMLElement): Promise<void> {
    if (this.busy()) return;
    this.submitted.set(true);
    this.serverError.set(null);
    if (this.userError() || this.passError()) { focusFirstInvalid(nativeForm); return; }
    this.busy.set(true);
    try {
      const res = await this.auth.login({username: this.username.trim(), password: this.password, otp: this.otp.trim()});
      if (res?.access_token) {
        // The boot initializer only starts the timer for a session restored on reload.
        this.inactivity.startTimer();
        await this.router.navigate(['/']);
      } else {
        this.serverError.set('That username and password do not match an account.');
      }
    } catch (e: unknown) {
      const error = e as {status?: number; error?: {code?: number; message?: string}};
      if (error?.error?.code === OTP_REQUIRED) this.needsOtp.set(true);
      this.serverError.set(
        error?.status === 0 ? 'The sign-in service cannot be reached. Check your connection and try again.'
          : error?.error?.message || 'Sign-in could not be completed. Check your details and try again.');
    } finally {
      this.busy.set(false);
    }
  }
}
