import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {Router} from '@angular/router';
import {ButtonComponent, IconButtonComponent, InputComponent, ThemeToggleComponent} from '../../shared/ui';
import {AuthService} from '../../services/auth.service';
import {DarkModeService} from '../../services/dark-mode.service';

/** Sign-in: centred 420px glass card on the page gradient, brand block, two fields, one action. */
@Component({
  selector: 'ea-login-page',
  standalone: true,
  imports: [FormsModule, InputComponent, ButtonComponent, ThemeToggleComponent, IconButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="corner"><ea-theme-toggle [theme]="theme.theme()" (toggle)="theme.toggleDarkMode()"/></div>
    <form class="card" (ngSubmit)="submit()" novalidate>
      <div class="brand">
        <div class="mark"></div>
        <div>
          <div class="name">eAttendance</div>
          <div class="line">JAMHURI YA MUUNGANO WA TANZANIA</div>
        </div>
      </div>
      <div class="intro">
        <div class="title">Sign in to your desk</div>
        <div class="sub">Use the account issued by your institution. Your role and scope load after sign-in.</div>
      </div>
      <div class="fields">
        <ea-input label="Username or official email" icon="user" name="username" autocomplete="username"
                  [(ngModel)]="username" [error]="userError()" (blurred)="touched.set(true)"/>
        <ea-input label="Password" icon="lock" name="password" autocomplete="current-password"
                  [type]="show() ? 'text' : 'password'" [(ngModel)]="password" [error]="passError() || serverError()">
          <ea-icon-button suffix [icon]="show() ? 'eyeOff' : 'eye'" [size]="22" [iconSize]="12"
                          [label]="show() ? 'Hide password' : 'Show password'" (pressed)="show.set(!show())"/>
        </ea-input>
      </div>
      <ea-button type="submit" [block]="true" [disabled]="busy()">{{ busy() ? 'Signing in…' : 'Sign in' }}</ea-button>
      <div class="foot">Forgotten your password? Ask your institution's HR Officer to reset it.</div>
    </form>
    <div class="legal">President's Office, Public Service Management and Good Governance · e-Government Authority</div>
  `,
  styles: [`
    :host {
      min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 22px;
      padding: 24px; background: var(--page); color: var(--text-1); font-family: var(--font); position: relative; overflow-y: auto;
    }
    .corner { position: absolute; top: 18px; right: 22px; }
    .card {
      width: 420px; max-width: 100%; display: flex; flex-direction: column; gap: 20px; padding: 28px 28px 24px;
      border-radius: var(--r-card); background: var(--drawer); border: 1px solid var(--glass-border);
      backdrop-filter: blur(var(--blur-drawer)); -webkit-backdrop-filter: blur(var(--blur-drawer));
      box-shadow: var(--shadow-pop); animation: riseIn var(--dur-pop) var(--ease-out);
    }
    .brand { display: flex; align-items: center; gap: 12px; }
    .mark {
      width: 40px; height: 40px; border-radius: var(--r-logo);
      background: var(--brand-mark) center / cover no-repeat;
    }
    .name { font-size: 15px; font-weight: 700; letter-spacing: -.2px; }
    .line { font-size: 10px; font-weight: 600; color: var(--text-4); letter-spacing: .3px; }
    .title { font-size: 22px; font-weight: 800; letter-spacing: -.6px; }
    .sub { font-size: 12.5px; font-weight: 500; color: var(--text-3); margin-top: 5px; line-height: 1.5; }
    .fields { display: flex; flex-direction: column; gap: 14px; }
    .foot { font-size: 11.5px; font-weight: 500; color: var(--text-3); text-align: center; line-height: 1.5; }
    .legal { font-size: 10.5px; font-weight: 600; color: var(--text-4); text-align: center; }
  `],
})
export class LoginPage {
  protected readonly theme = inject(DarkModeService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected username = '';
  protected password = '';
  protected readonly show = signal(false);
  protected readonly busy = signal(false);
  protected readonly touched = signal(false);
  protected readonly submitted = signal(false);
  protected readonly serverError = signal<string | null>(null);

  protected userError(): string | null {
    return (this.submitted() || this.touched()) && !this.username.trim() ? 'Enter your username or official email.' : null;
  }

  protected passError(): string | null {
    return this.submitted() && !this.password ? 'Enter your password.' : null;
  }

  protected async submit(): Promise<void> {
    this.submitted.set(true);
    this.serverError.set(null);
    if (this.userError() || this.passError()) return;
    this.busy.set(true);
    try {
      const res = await this.auth.login({username: this.username.trim(), password: this.password});
      if (res?.access_token) {
        await this.router.navigate(['/']);
      } else {
        this.serverError.set('That username and password do not match an account.');
      }
    } catch (e: unknown) {
      const status = (e as {status?: number})?.status;
      this.serverError.set(
        status === 0 ? 'The sign-in service cannot be reached. Check your connection and try again.'
          : 'That username and password do not match an account.');
    } finally {
      this.busy.set(false);
    }
  }
}
