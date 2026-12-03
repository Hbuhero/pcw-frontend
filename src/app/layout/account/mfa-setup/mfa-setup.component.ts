import {ChangeDetectionStrategy, Component, inject, output, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ButtonComponent, InputComponent} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {BEGIN_MFA_ENROLLMENT, CONFIRM_MFA_ENROLLMENT} from '../../../store/entities/account/account.graphql';
import {RecoveryCodesComponent} from '../recovery-codes/recovery-codes.component';

/**
 * Two-factor enrolment: start, add the key to an authenticator app, confirm with a code, keep the
 * recovery codes. Used on the security tab and on the restricted-session screen (8015).
 */
@Component({
  selector: 'pcw-mfa-setup',
  standalone: true,
  imports: [FormsModule, ButtonComponent, InputComponent, RecoveryCodesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './mfa-setup.component.html',
  styleUrl: './mfa-setup.component.scss',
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
