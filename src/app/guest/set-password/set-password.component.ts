import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder, Validators} from '@angular/forms';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {FORM_IMPORTS} from '../../shared/material-module/form-imports';
import {AppValidators} from '../../shared/validators/input-validators';
import {readyToSubmit} from '../../shared/helpers/forms';
import {GraphqlService} from '../../services/graphql.service';
import {firstResult} from '../../store/base.entity';
import {SET_PASSWORD} from '../../store/entities/account/account.graphql';
import {GuestCardComponent} from '../guest-card/guest-card.component';

/**
 * /auth/set-password/:token — the link in both the password-reset email and the invitation email
 * (PASSWORD_RESET_PATH in the backend), so it also activates an invited account. Strength rules
 * live in the backend (the minimum length is a runtime setting); its message is shown as-is.
 */
@Component({
  selector: 'pcw-set-password-page',
  standalone: true,
  imports: [...FORM_IMPORTS, RouterLink, GuestCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './set-password.component.html',
  styleUrl: './set-password.component.scss',
})
export class SetPasswordComponent {
  private readonly graphqlService = inject(GraphqlService);
  private readonly token = inject(ActivatedRoute).snapshot.paramMap.get('token') ?? '';
  protected readonly form = inject(FormBuilder).nonNullable.group({
    newPassword: ['', [Validators.required, AppValidators.password]],
    confirmPassword: ['', Validators.required],
  }, {validators: AppValidators.passwordMatch('newPassword', 'confirmPassword')});
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null); protected readonly done = signal<string | null>(null);

  protected async submit(form: HTMLElement): Promise<void> {
    this.error.set(null);
    if (this.busy() || !readyToSubmit(this.form, form)) return;
    this.busy.set(true);
    try {
      const response = await this.graphqlService.mutate({mutation: SET_PASSWORD, variables: {input: {token: this.token, ...this.form.getRawValue()}}});
      const result = firstResult(response?.data);
      if (result?.status) this.done.set(result.message || 'Your password is set. You can sign in now.');
      else this.error.set(result?.message || 'Your password could not be set. Try again.');
    } catch { this.error.set('The server could not be reached. Try again.'); } finally { this.busy.set(false); }
  }
}
