import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {ButtonComponent} from '../../shared/ui/actions/actions.components';
import {ConfirmService} from '../../shared/ui/overlays/overlays.components';
import {AuthService} from '../../services/auth.service';
import {AccessService} from '../../services/access.service';

/** Sample landing page for the temporary BACKOFFICE role; a placeholder until the back office is designed. */
@Component({
  selector: 'pcw-backoffice', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent],
  templateUrl: './backoffice.component.html',
  styleUrl: './backoffice.component.scss',
})
export class BackofficeComponent {
  protected readonly access = inject(AccessService);
  private readonly auth = inject(AuthService);
  private readonly confirm = inject(ConfirmService);

  protected async signOut(): Promise<void> {
    if (await this.confirm.ask({title: 'Sign out of Portico?', message: 'You will need to sign in again to continue.', confirmLabel: 'Sign out'})) {
      await this.auth.logout(); this.access.clear();
    }
  }
}
