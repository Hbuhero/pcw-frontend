import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {Router} from '@angular/router';
import {ButtonComponent, InputComponent} from '../shared/ui';
import {AccessService, MFA_ENROLMENT_REQUIRED, PASSWORD_CHANGE_REQUIRED} from '../services/access.service';
import {AccountService} from '../services/account.service';
import {ApiService, errorMessage} from '../services/api.service';
import {AuthService} from '../services/auth.service';
import {ACCEPT_CONSENTS} from '../store/entities/account/account.graphql';
import {MfaSetupComponent} from '../layout/account/mfa-setup.component';
import {GUEST_FORM_STYLES, GuestCardComponent} from './guest-card.component';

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
  imports: [FormsModule, ButtonComponent, InputComponent, MfaSetupComponent, GuestCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <pcw-guest-card wide [title]="title()" [sub]="sub()">
      @switch (step()) {
        @case ('password') {
          <form (ngSubmit)="changePassword()" novalidate>
            <div class="fields">
              <ea-input label="Current password" type="password" icon="lock" name="old" autocomplete="current-password" [disabled]="busy()" [(ngModel)]="oldPassword"/>
              <ea-input label="New password" type="password" icon="lock" name="new" autocomplete="new-password" [disabled]="busy()" [(ngModel)]="newPassword"
                        hint="Mix upper- and lower-case letters, a digit and a symbol."/>
              <ea-input label="Repeat new password" type="password" icon="lock" name="confirm" autocomplete="new-password" [disabled]="busy()" [(ngModel)]="confirmPassword"
                        [error]="confirmPassword() && confirmPassword() !== newPassword() ? 'The two passwords are different.' : null"/>
            </div>
            @if (error()) { <p class="server-error" role="alert">{{ error() }}</p> }
            <ea-button type="submit" [block]="true" [busy]="busy()"
                       [disabled]="!oldPassword() || !newPassword() || newPassword() !== confirmPassword()">Change password</ea-button>
          </form>
        }
        @case ('mfa') { <pcw-mfa-setup (finished)="next()"/> }
        @case ('consents') {
          <div class="body">
            <p class="hint">Portico's terms or privacy notice changed since you last agreed ({{ consents().join(', ') }}). Read them and accept to carry on.</p>
            @if (error()) { <p class="server-error" role="alert">{{ error() }}</p> }
            <ea-button [block]="true" [busy]="busy()" (pressed)="accept()">I accept</ea-button>
          </div>
        }
        @case ('done') { <p class="hint" role="status">Opening Portico…</p> }
      }
      <div class="foot"><button type="button" class="signout" (click)="signOut()">Sign out instead</button></div>
    </pcw-guest-card>
  `,
  styles: [GUEST_FORM_STYLES, `
    :host { display: contents; }
    .signout { border: 0; background: none; padding: 0; font: inherit; color: var(--color-accent-ink); cursor: pointer; text-decoration: underline; }
  `],
})
export class CompleteSessionPage {
  private readonly access = inject(AccessService);
  private readonly account = inject(AccountService);
  private readonly api = inject(ApiService);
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

  protected readonly oldPassword = signal(''); protected readonly newPassword = signal(''); protected readonly confirmPassword = signal('');
  protected readonly busy = signal(false); protected readonly error = signal<string | null>(null);

  constructor() { void this.next(); }

  /** Re-read the session: the backend decides what is still outstanding. */
  protected async next(): Promise<void> {
    this.error.set(null);
    await this.access.refresh();
    if (this.step() === 'done') await this.router.navigateByUrl('/');
  }

  protected async changePassword(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true); this.error.set(null);
    try { await this.account.changePassword(this.oldPassword(), this.newPassword(), this.confirmPassword()); await this.next(); }
    catch (e) { this.error.set(errorMessage(e)); } finally { this.busy.set(false); }
  }

  protected async accept(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true); this.error.set(null);
    try { await this.api.run(ACCEPT_CONSENTS); await this.next(); }
    catch (e) { this.error.set(errorMessage(e)); } finally { this.busy.set(false); }
  }

  protected async signOut(): Promise<void> { await this.auth.logout(); this.access.clear(); }
}
