import {ChangeDetectionStrategy, Component, inject, output, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ButtonComponent, InputComponent} from '../../shared/ui';
import {ApiService, errorMessage} from '../../services/api.service';
import {BEGIN_MFA_ENROLLMENT, CONFIRM_MFA_ENROLLMENT} from '../../store/entities/account/account.graphql';
import {RecoveryCodesComponent} from './recovery-codes.component';

/**
 * Two-factor enrolment: start, add the key to an authenticator app, confirm with a code, keep the
 * recovery codes. Used on the security tab and on the restricted-session screen (8015).
 */
@Component({
  selector: 'pcw-mfa-setup',
  standalone: true,
  imports: [FormsModule, ButtonComponent, InputComponent, RecoveryCodesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (step()) {
      @case ('start') {
        <p class="muted">Two-factor sign-in asks for a six-digit code from an authenticator app (Google Authenticator,
          Microsoft Authenticator, 1Password and similar) after your password.</p>
        @if (error()) { <p class="server-error" role="alert">{{ error() }}</p> }
        <div class="actions"><ea-button icon="lock" [busy]="busy()" (pressed)="begin()">Set up two-factor sign-in</ea-button></div>
      }
      @case ('confirm') {
        <ol class="steps">
          <li>
            <strong>Add this key to your authenticator app.</strong>
            <span class="key mono" aria-label="Setup key">{{ grouped(secret()) }}</span>
            <span class="muted small">On this phone? <a [href]="uri()">Open it in your authenticator app</a>.</span>
          </li>
          <li>
            <form class="confirm" (ngSubmit)="confirm()" novalidate>
              <ea-input label="Enter the six-digit code the app shows" name="otp" autocomplete="one-time-code" inputmode="numeric"
                        [maxLength]="6" [disabled]="busy()" [(ngModel)]="otp" [error]="error()"/>
              <ea-button type="submit" [busy]="busy()" [disabled]="otp().trim().length < 6">Turn on</ea-button>
            </form>
          </li>
        </ol>
      }
      @case ('done') {
        <pcw-recovery-codes [codes]="codes()"/>
        <div class="actions"><ea-button (pressed)="finished.emit()">I have saved my recovery codes</ea-button></div>
      }
    }
  `,
  styles: [`
    :host { display:grid; gap:16px; }
    p { margin:0; line-height:1.6; } .muted { color:var(--color-text-secondary); } .small { font-size:13px; }
    .server-error { margin:0; color:var(--color-danger); font-size:14px; }
    .actions { display:flex; gap:12px; flex-wrap:wrap; }
    .steps { margin:0; padding-left:20px; display:grid; gap:20px; } .steps li { display:grid; gap:8px; }
    .key { display:inline-block; padding:10px 14px; border-radius:8px; background:var(--color-surface-subtle); font:600 16px/24px ui-monospace, monospace; letter-spacing:.04em; overflow-wrap:anywhere; }
    .confirm { display:flex; gap:12px; align-items:flex-start; flex-wrap:wrap; } .confirm ea-input { flex:1 1 240px; }
    .confirm ea-button { margin-top:26px; }
    a { color:var(--color-accent-ink); }
  `],
})
export class MfaSetupComponent {
  private readonly api = inject(ApiService);
  /** Fires once the person has seen their recovery codes. */
  readonly finished = output<void>();
  protected readonly step = signal<'start' | 'confirm' | 'done'>('start');
  protected readonly secret = signal(''); protected readonly uri = signal('');
  protected readonly otp = signal(''); protected readonly codes = signal<string[]>([]);
  protected readonly busy = signal(false); protected readonly error = signal<string | null>(null);

  protected grouped(secret: string): string { return secret.replace(/(.{4})/g, '$1 ').trim(); }

  protected async begin(): Promise<void> {
    this.busy.set(true); this.error.set(null);
    try {
      const setup = await this.api.save<{secret: string; otpauthUri: string}>(BEGIN_MFA_ENROLLMENT);
      this.secret.set(setup.secret); this.uri.set(setup.otpauthUri); this.step.set('confirm');
    } catch (e) { this.error.set(errorMessage(e)); } finally { this.busy.set(false); }
  }

  protected async confirm(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true); this.error.set(null);
    try {
      const result = await this.api.save<{recoveryCodes: string[]}>(CONFIRM_MFA_ENROLLMENT, {otp: this.otp().trim()});
      this.codes.set(result.recoveryCodes ?? []); this.step.set('done');
    } catch (e) { this.error.set(errorMessage(e)); } finally { this.busy.set(false); }
  }
}
