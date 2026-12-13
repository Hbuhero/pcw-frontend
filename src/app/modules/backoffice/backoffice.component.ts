import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {DialogService} from '../../services/dialog.service';
import {AuthService} from '../../services/auth.service';
import {ProfileService} from '../../services/profile.service';

/** Sample landing page for the temporary BACKOFFICE role; a placeholder until the back office is designed. */
@Component({
  selector: 'pcw-backoffice', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule],
  templateUrl: './backoffice.component.html',
  styleUrl: './backoffice.component.scss',
})
export class BackofficeComponent {
  protected readonly auth = inject(AuthService);
  private readonly profileService = inject(ProfileService);
  private readonly dialog = inject(DialogService);

  protected async signOut(): Promise<void> {
    if (await this.dialog.confirmation({title: 'Sign out of Portico?', message: 'You will need to sign in again to continue.', confirmLabel: 'Sign out'})) {
      await this.auth.logout(); this.profileService.clear();
    }
  }
}
