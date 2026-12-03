import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormControl, Validators, FormGroup} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {FORM_IMPORTS} from '../../shared/material-module/form-imports';
import {AppValidators} from '../../shared/validators/input-validators';
import {readyToSubmit} from '../../shared/helpers/forms';
import {ApiService, errorMessage} from '../../services/api.service';
import {REQUEST_PASSWORD_RESET} from '../../store/entities/account/account.graphql';
import {GuestCardComponent} from '../guest-card/guest-card.component';

/**
 * Ask for a reset link. The backend answers the same way whether or not the address has an
 * account, so the page never reveals who is registered.
 */
@Component({
  selector: 'pcw-forgot-password-page',
  standalone: true,
  imports: [...FORM_IMPORTS, RouterLink, GuestCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss',
})
export class ForgotPasswordComponent {
  private readonly api = inject(ApiService);
  protected readonly email = new FormControl('', {nonNullable: true, validators: [Validators.required, AppValidators.email]});
  /** Gives the <form> its directive: (ngSubmit) and the submitted state mat-error reads. */
  protected readonly form = new FormGroup({email: this.email});
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null); protected readonly sent = signal<string | null>(null);

  protected async submit(form: HTMLElement): Promise<void> {
    this.error.set(null);
    if (this.busy() || !readyToSubmit(this.email, form)) return;
    this.busy.set(true);
    try {
      const {message} = await this.api.run(REQUEST_PASSWORD_RESET, {email: this.email.value.trim()});
      this.sent.set(message || 'If that address has an account, a reset link is on its way.');
    } catch (e) { this.error.set(errorMessage(e)); } finally { this.busy.set(false); }
  }
}
