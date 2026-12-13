import {ChangeDetectionStrategy, Component, computed, inject, input} from '@angular/core';
import {AccountService} from '../../../services/account.service';
import {AuthService} from '../../../services/auth.service';

/** The signed-in person's photo, falling back to their initials until (or unless) there is one. */
@Component({
  selector: 'user-avatar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[style.width.px]': 'size()', '[style.height.px]': 'size()', '[style.font-size.px]': 'size() * .38', 'aria-hidden': 'true'},
  templateUrl: './user-avatar.component.html',
  styleUrl: './user-avatar.component.scss',
})
export class UserAvatarComponent {
  protected readonly account = inject(AccountService);
  private readonly auth = inject(AuthService);
  readonly size = input(32);
  /** Recomputed when the profile changes in storage (via AccountService.profileVersion). */
  protected readonly initials = computed(() => { this.account.profileVersion(); return this.auth.initials(); });
}
