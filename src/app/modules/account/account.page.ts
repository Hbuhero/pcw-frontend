import {ChangeDetectionStrategy, Component} from '@angular/core';
import {RouterLink, RouterLinkActive, RouterOutlet} from '@angular/router';
import {ADMIN_STYLES} from '../../shared/components/admin/admin.styles';

/** My account: profile, security, activity and notification preferences, one tab each. */
@Component({
  selector: 'pcw-account-page',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="section-nav" aria-label="Account sections">
      <a routerLink="." routerLinkActive="active" [routerLinkActiveOptions]="{exact: true}" ariaCurrentWhenActive="page">Profile</a>
      <a routerLink="security" routerLinkActive="active" ariaCurrentWhenActive="page">Security</a>
      <a routerLink="activity" routerLinkActive="active" ariaCurrentWhenActive="page">Activity</a>
      <a routerLink="preferences" routerLinkActive="active" ariaCurrentWhenActive="page">Notifications</a>
    </nav>
    <router-outlet/>
  `,
  styles: [ADMIN_STYLES],
})
export class AccountPage {}
