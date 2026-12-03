import {ChangeDetectionStrategy, Component, inject, input} from '@angular/core';
import {AccountService} from '../../../services/account.service';
import {AccessService} from '../../../services/access.service';

/** The signed-in person's photo, falling back to their initials until (or unless) there is one. */
@Component({
  selector: 'pcw-user-avatar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[style.width.px]': 'size()', '[style.height.px]': 'size()', '[style.font-size.px]': 'size() * .38', 'aria-hidden': 'true'},
  templateUrl: './user-avatar.component.html',
  styleUrl: './user-avatar.component.scss',
})
export class UserAvatarComponent {
  protected readonly account = inject(AccountService);
  protected readonly access = inject(AccessService);
  readonly size = input(32);
}
