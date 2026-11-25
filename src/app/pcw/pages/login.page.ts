import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {Router} from '@angular/router';
import {ButtonComponent, IconButtonComponent, InputComponent} from '../../shared/ui';
import {AuthService} from '../../services/auth.service';
import {focusFirstInvalid} from '../../shared/ui/forms/validation-summary.component';

/** Sign-in: centred 420px glass card on the page gradient, brand block, two fields, one action. */
@Component({
  selector: 'ea-login-page',
  standalone: true,
  imports: [FormsModule, InputComponent, ButtonComponent, IconButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form #nativeForm class="card" (ngSubmit)="submit(nativeForm)" [attr.aria-busy]="busy()" novalidate>
      <div class="brand">
        <div class="mark"></div>
        <div>
          <div class="name">Portico</div>
          <div class="line">Construction Works</div>
        </div>
      </div>
      <div class="intro">
        <div class="title">Sign in to your desk</div>
        <div class="sub">Use your staff account. Your role loads after sign-in.</div>
      </div>
      <div class="fields">
        <ea-input label="Username or official email" icon="user" name="username" autocomplete="username"
                  [required]="true" [disabled]="busy()" [(ngModel)]="username" [error]="userError()" (blurred)="touched.set(true)"/>
        <ea-input label="Password" icon="lock" name="password" autocomplete="current-password"
                  [type]="show() ? 'text' : 'password'" [required]="true" [disabled]="busy()" [(ngModel)]="password" [error]="passError()">
          <ea-icon-button suffix [icon]="show() ? 'eyeOff' : 'eye'" [size]="44" [iconSize]="18" [disabled]="busy()"
                          [label]="show() ? 'Hide password' : 'Show password'" (pressed)="show.set(!show())"/>
        </ea-input>
        @if(needsOtp()) {
          <ea-input label="Two-factor code" icon="lock" name="otp" autocomplete="one-time-code"
                    [required]="true" [disabled]="busy()" [(ngModel)]="otp"/>
        }
      </div>
      @if(serverError()) { <p class="server-error" role="alert">{{ serverError() }}</p> }
      <ea-button type="submit" [block]="true" [busy]="busy()">{{ busy() ? 'Signing in…' : 'Sign in' }}</ea-button>
      <div class="foot">Forgotten your password? Contact your system administrator.</div>
    </form>
    <div class="legal">Portico Construction Works</div>
  `,
  styles: [`
    :host {
      min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 22px;
      padding: 24px; background: var(--page); color: var(--text-1); font-family: var(--font); position: relative; overflow-y: auto;
    }
    .server-error { margin:0; color:var(--color-danger); font-size:14px; }
    @media(max-width:767px) { .card { padding:24px 16px; } :host { padding:16px; } }
    .card {
      width: 420px; max-width: 100%; display: flex; flex-direction: column; gap: 20px; padding: 28px 28px 24px;
      border-radius: var(--r-card); background: var(--drawer); border: 1px solid var(--glass-border);
      
      box-shadow:none; animation: riseIn var(--dur-pop) var(--ease-out);
    }
    .brand { display: flex; align-items: center; gap: 12px; }
    .mark {
      width: 40px; height: 40px; border-radius: var(--r-logo);
      background: var(--brand-mark) center / cover no-repeat;
    }
    .name { font-size:20px; font-weight:600; }
    .line { font-size:12px; font-weight:400; color: var(--text-4); letter-spacing: .3px; }
    .title { font-size:24px; line-height:32px; font-weight:600; }
    .sub { font-size:14px; font-weight:400; color: var(--text-3); margin-top: 5px; line-height: 1.5; }
    .fields { display: flex; flex-direction: column; gap: 14px; }
    .foot { font-size:12px; font-weight:400; color: var(--text-3); text-align: center; line-height: 1.5; }
    .legal { font-size:12px; font-weight:400; color: var(--text-4); text-align: center; }
  `],
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected username = '';
  protected password = '';
  protected otp = '';
  protected readonly show = signal(false);
  protected readonly busy = signal(false);
  protected readonly touched = signal(false);
  protected readonly submitted = signal(false);
  protected readonly serverError = signal<string | null>(null);
  protected readonly needsOtp = signal(false);

  protected userError(): string | null {
    return (this.submitted() || this.touched()) && !this.username.trim() ? 'Enter your username or official email.' : null;
  }

  protected passError(): string | null {
    return this.submitted() && !this.password ? 'Enter your password.' : null;
  }

  protected async submit(nativeForm:HTMLElement): Promise<void> {
    if(this.busy())return;
    this.submitted.set(true);
    this.serverError.set(null);
    if (this.userError() || this.passError()) { focusFirstInvalid(nativeForm); return; }
    this.busy.set(true);
    try {
      const res = await this.auth.login({username: this.username.trim(), password: this.password, otp: this.otp.trim()});
      if (res?.access_token) {
        await this.router.navigate(['/']);
      } else {
        this.serverError.set('That username and password do not match an account.');
      }
    } catch (e: unknown) {
      const error = e as {status?: number; error?: {code?: number; message?: string}};
      const status = error?.status;
      if (error?.error?.code === 8014) {
        this.needsOtp.set(true);
      }
      this.serverError.set(
        status === 0 ? 'The sign-in service cannot be reached. Check your connection and try again.'
          : error?.error?.message || 'Sign-in could not be completed. Check your details and try again.');
    } finally {
      this.busy.set(false);
    }
  }
}
