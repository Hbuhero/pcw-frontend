import {ChangeDetectionStrategy, Component, inject, output, signal} from '@angular/core';
import {FormControl, ReactiveFormsModule, Validators, FormGroup} from '@angular/forms';
import {MatButton} from '@angular/material/button';
import {MatFormField, MatError, MatLabel} from '@angular/material/form-field';
import {MatIcon} from '@angular/material/icon';
import {MatInput} from '@angular/material/input';
import {FieldErrorPipe} from '../../../../shared/pipes/field-error.pipe';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {BEGIN_MFA_ENROLLMENT, CONFIRM_MFA_ENROLLMENT} from '../../../../store/entities/account/account.graphql';
import {RecoveryCodesComponent} from '../recovery-codes/recovery-codes.component';

/**
 * Two-factor enrolment: start, add the key to an authenticator app, confirm with a code, keep the
 * recovery codes. Used on the security tab and on the restricted-session screen (8015).
 */
@Component({
  selector: 'mfa-setup',
  standalone: true,
  imports: [ReactiveFormsModule, MatButton, MatFormField, MatLabel, MatError, MatInput, MatIcon, FieldErrorPipe, RecoveryCodesComponent],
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
  protected readonly otp = new FormControl('', {nonNullable: true, validators: [Validators.required, Validators.pattern(/^\s*\d{6}\s*$/)]});
  /** Gives the <form> its directive: (ngSubmit) and the submitted state mat-error reads. */
  protected readonly form = new FormGroup({otp: this.otp});
  protected readonly codes = signal<string[]>([]);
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
    if (this.otp.invalid) { this.otp.markAsTouched(); return; }
    this.busy.set(true); this.error.set(null);
    try {
      const result = await this.api.save<{recoveryCodes: string[]}>(CONFIRM_MFA_ENROLLMENT, {otp: this.otp.value.trim()});
      this.codes.set(result.recoveryCodes ?? []); this.step.set('done');
    } catch (e) { this.error.set(errorMessage(e)); } finally { this.busy.set(false); }
  }
}
