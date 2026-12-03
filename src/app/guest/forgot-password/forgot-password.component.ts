import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {ButtonComponent, InputComponent} from '../../shared/ui';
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
  imports: [FormsModule, RouterLink, InputComponent, ButtonComponent, GuestCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.scss',
})
export class ForgotPasswordComponent {
  private readonly api = inject(ApiService);
  protected readonly email = signal('');
  protected readonly busy = signal(false); protected readonly submitted = signal(false);
  protected readonly error = signal<string | null>(null); protected readonly sent = signal<string | null>(null);

  protected valid(): boolean { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email().trim()); }

  protected async submit(): Promise<void> {
    this.submitted.set(true); this.error.set(null);
    if (!this.valid() || this.busy()) return;
    this.busy.set(true);
    try {
      const {message} = await this.api.run(REQUEST_PASSWORD_RESET, {email: this.email().trim()});
      this.sent.set(message || 'If that address has an account, a reset link is on its way.');
    } catch (e) { this.error.set(errorMessage(e)); } finally { this.busy.set(false); }
  }
}
