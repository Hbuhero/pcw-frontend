import {ChangeDetectionStrategy, Component, inject, input} from '@angular/core';
import {AccountService} from '../../services/account.service';
import {PcwAccessService} from '../../services/access.service';

/** The signed-in person's photo, falling back to their initials until (or unless) there is one. */
@Component({
  selector: 'pcw-user-avatar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[style.width.px]': 'size()', '[style.height.px]': 'size()', '[style.font-size.px]': 'size() * .38', 'aria-hidden': 'true'},
  template: `
    @if (account.photoUrl(); as src) { <img [src]="src" alt=""/> }
    @else { {{ access.initials() }} }
  `,
  styles: [`
    :host { display:grid; place-items:center; flex-shrink:0; overflow:hidden; border-radius:50%; font-weight:600;
      background:var(--color-accent-soft); color:var(--color-accent-ink); border:1px solid var(--color-border); }
    img { width:100%; height:100%; object-fit:cover; }
  `],
})
export class UserAvatarComponent {
  protected readonly account = inject(AccountService);
  protected readonly access = inject(PcwAccessService);
  readonly size = input(32);
}
