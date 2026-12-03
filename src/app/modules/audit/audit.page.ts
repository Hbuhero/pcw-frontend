import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {RouterLink, RouterLinkActive, RouterOutlet} from '@angular/router';
import {AccessService} from '../../services/access.service';
import {ADMIN_STYLES} from '../../shared/components/admin/admin.styles';

/** Audit and monitoring: what changed, who signed in, and what failed. */
@Component({
  selector: 'pcw-audit-page',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="section-nav" aria-label="Audit sections">
      <a routerLink="." routerLinkActive="active" [routerLinkActiveOptions]="{exact: true}" ariaCurrentWhenActive="page">Overview</a>
      @if (access.can('can_view_audit_logs')) { <a routerLink="logs" routerLinkActive="active" ariaCurrentWhenActive="page">Change log</a> }
      @if (access.canAny(['can_view_login_history', 'can_view_audit_logs'])) { <a routerLink="sign-ins" routerLinkActive="active" ariaCurrentWhenActive="page">Sign-ins</a> }
      @if (access.can('can_view_endpoint_logs')) { <a routerLink="errors" routerLinkActive="active" ariaCurrentWhenActive="page">Errors</a> }
    </nav>
    <router-outlet/>
  `,
  styles: [ADMIN_STYLES],
})
export class AuditPage {
  protected readonly access = inject(AccessService);
}
