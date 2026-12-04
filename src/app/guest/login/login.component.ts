import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormBuilder, Validators} from '@angular/forms';
import {Router, RouterLink} from '@angular/router';
import {FORM_IMPORTS} from '../../shared/material-module/form-imports';
import {AppValidators} from '../../shared/validators/input-validators';
import {readyToSubmit} from '../../shared/helpers/forms';
import {AuthService} from '../../services/auth.service';
import {GraphqlService} from '../../services/graphql.service';
import {firstResult} from '../../store/base.entity';
import {InactivityTimerService} from '../../services/inactivity-timer.service';
import {SIGN_IN_PROVIDERS} from '../../store/entities/account/account.graphql';
import {GuestCardComponent} from '../guest-card/guest-card.component';

/** Login code 8014: the account has two-factor sign-in, so the token request needs the code too. */
const OTP_REQUIRED = 8014;

@Component({
  selector: 'pcw-login-page',
  standalone: true,
  imports: [...FORM_IMPORTS, RouterLink, GuestCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly graphqlService = inject(GraphqlService);
  private readonly router = inject(Router);
  private readonly inactivity = inject(InactivityTimerService);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    username: ['', AppValidators.requiredText],
    password: ['', Validators.required],
    otp: [''],
  });
  protected readonly busy = signal(false);
  protected readonly serverError = signal<string | null>(null);
  protected readonly needsOtp = signal(false);
  private readonly providers = signal<Array<{key: string; label: string}>>([]);
  protected readonly directory = computed(() => this.providers().some(provider => /ldap|directory/i.test(provider.key)));

  constructor() {
    // Optional: only changes a hint, so a failure is silent.
    this.graphqlService.query({query: SIGN_IN_PROVIDERS}).then(response => {
      const result = firstResult<Array<{key: string; label: string}>>(response?.data);
      if (result?.status) this.providers.set((result.dataList ?? []).filter(Boolean));
    }, () => undefined);
  }

  protected async submit(nativeForm: HTMLElement): Promise<void> {
    if (this.busy()) return;
    this.serverError.set(null);
    if (!readyToSubmit(this.form, nativeForm)) return;
    const {username, password, otp} = this.form.getRawValue();
    this.busy.set(true);
    this.form.disable();
    try {
      const res = await this.auth.login({username: username.trim(), password, otp: otp.trim()});
      if (res?.access_token) {
        // The boot initializer only starts the timer for a session restored on reload.
        this.inactivity.startTimer();
        await this.router.navigate(['/']);
      } else {
        this.serverError.set('That username and password do not match an account.');
      }
    } catch (e: unknown) {
      const error = e as {status?: number; error?: {code?: number; message?: string}};
      if (error?.error?.code === OTP_REQUIRED) this.askForOtp();
      this.serverError.set(
        error?.status === 0 ? 'The sign-in service cannot be reached. Check your connection and try again.'
          : error?.error?.message || 'Sign-in could not be completed. Check your details and try again.');
    } finally {
      this.busy.set(false);
      this.form.enable();
    }
  }

  /** The account has two-factor sign-in: the code becomes required for the next attempt. */
  private askForOtp(): void {
    this.needsOtp.set(true);
    this.form.controls.otp.setValidators(AppValidators.requiredText);
    this.form.controls.otp.updateValueAndValidity();
  }
}
