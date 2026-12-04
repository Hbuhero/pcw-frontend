import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormBuilder, Validators} from '@angular/forms';
import {Router} from '@angular/router';
import {FORM_IMPORTS} from '../../shared/material-module/form-imports';
import {AppValidators} from '../../shared/validators/input-validators';
import {readyToSubmit} from '../../shared/helpers/forms';
import {AccessService, MFA_ENROLMENT_REQUIRED, PASSWORD_CHANGE_REQUIRED} from '../../services/access.service';
import {AccountService} from '../../services/account.service';
import {GraphqlService} from '../../services/graphql.service';
import {firstResult} from '../../store/base.entity';
import {AuthService} from '../../services/auth.service';
import {ACCEPT_CONSENTS} from '../../store/entities/account/account.graphql';
import {MfaSetupComponent} from '../../modules/account/components/mfa-setup/mfa-setup.component';
import {GuestCardComponent} from '../guest-card/guest-card.component';

type Step = 'password' | 'mfa' | 'consents' | 'done';

/**
 * /auth/complete — a signed-in session the backend has restricted (meQuery.restrictionCode, or
 * pending consents). Until each step is done every other operation answers 8015/8016, so the
 * shell's restrictedSessionGuard sends the person here; this page walks them through in order and
 * then into the app.
 */
@Component({
  selector: 'pcw-complete-session-page',
  standalone: true,
  imports: [...FORM_IMPORTS, MfaSetupComponent, GuestCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './complete-session.component.html',
  styleUrl: './complete-session.component.scss',
})
export class CompleteSessionComponent {
  private readonly access = inject(AccessService);
  private readonly account = inject(AccountService);
  private readonly graphqlService = inject(GraphqlService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly consents = computed(() => this.access.session()?.pendingConsents ?? []);
  protected readonly step = computed<Step>(() => {
    const session = this.access.session();
    if (session?.restrictionCode === PASSWORD_CHANGE_REQUIRED) return 'password';
    if (session?.restrictionCode === MFA_ENROLMENT_REQUIRED) return 'mfa';
    if (session?.pendingConsents.length) return 'consents';
    return 'done';
  });
  protected readonly title = computed(() => ({
    password: 'Choose a new password', mfa: 'Turn on two-factor sign-in', consents: 'Accept the updated terms', done: 'All set',
  })[this.step()]);
  protected readonly sub = computed(() => ({
    password: 'Your administrator asked for a new password before you continue.',
    mfa: 'Your account needs two-factor sign-in before you continue.',
    consents: null, done: null,
  })[this.step()]);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    oldPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, AppValidators.password]],
    confirmPassword: ['', Validators.required],
  }, {validators: AppValidators.passwordMatch('newPassword', 'confirmPassword')});
  protected readonly busy = signal(false); protected readonly error = signal<string | null>(null);

  constructor() { void this.next(); }

  /** Re-read the session: the backend decides what is still outstanding. */
  protected async next(): Promise<void> {
    this.error.set(null);
    await this.access.refresh();
    if (this.step() === 'done') await this.router.navigateByUrl('/');
  }

  protected async changePassword(form: HTMLElement): Promise<void> {
    if (this.busy() || !readyToSubmit(this.form, form)) return;
    const {oldPassword, newPassword, confirmPassword} = this.form.getRawValue();
    this.busy.set(true); this.error.set(null);
    try { await this.account.changePassword(oldPassword, newPassword, confirmPassword); await this.next(); }
    catch (e) { this.error.set((e as Error)?.message || 'Your password could not be changed. Try again.'); } finally { this.busy.set(false); }
  }

  protected async accept(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true); this.error.set(null);
    try {
      const response = await this.graphqlService.mutate({mutation: ACCEPT_CONSENTS});
      const result = firstResult(response?.data);
      if (result?.status) await this.next();
      else this.error.set(result?.message || 'The terms could not be accepted. Try again.');
    } catch { this.error.set('The server could not be reached. Try again.'); } finally { this.busy.set(false); }
  }

  protected async signOut(): Promise<void> { await this.auth.logout(); this.access.clear(); }
}
