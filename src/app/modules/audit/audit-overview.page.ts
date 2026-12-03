import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {Router} from '@angular/router';
import {CounterCardComponent} from '../../shared/ui';
import {ApiService, errorMessage} from '../../services/api.service';
import {AccessService} from '../../services/access.service';
import {ADMIN_STYLES} from '../../shared/components/admin/admin.styles';
import {AUDIT_STATS} from '../../store/entities/audit/audit.graphql';

interface Stats { actionsToday: number; actionsTotal: number; actorsToday: number; loginsToday: number; failedLoginsToday: number; errorsToday: number; unresolvedErrors: number; }

@Component({
  selector: 'pcw-audit-overview-page',
  standalone: true,
  imports: [CounterCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (error()) {
      <p class="server-error" role="alert">{{ error() }}</p>
    } @else if (stats(); as s) {
      <div class="stats">
        <ea-counter-card label="Changes today" [value]="s.actionsToday" [sub]="s.actionsTotal + ' in total'" [clickable]="canLogs" (activate)="go('logs')"/>
        <ea-counter-card label="People who made changes today" [value]="s.actorsToday" [clickable]="canLogs" (activate)="go('logs')"/>
        <ea-counter-card label="Sign-ins today" [value]="s.loginsToday" [clickable]="canSignIns" (activate)="go('sign-ins')"/>
        <ea-counter-card label="Failed sign-ins today" [value]="s.failedLoginsToday" [tone]="s.failedLoginsToday ? 'amber' : null"
                         [clickable]="canSignIns" (activate)="go('sign-ins')"/>
        <ea-counter-card label="Errors today" [value]="s.errorsToday" [tone]="s.errorsToday ? 'rose' : null" [clickable]="canErrors" (activate)="go('errors')"/>
        <ea-counter-card label="Unresolved errors" [value]="s.unresolvedErrors" [tone]="s.unresolvedErrors ? 'rose' : 'green'"
                         [clickable]="canErrors" (activate)="go('errors')"/>
      </div>
    } @else { <p class="muted">Loading…</p> }
  `,
  styles: [ADMIN_STYLES],
})
export class AuditOverviewPage {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly access = inject(AccessService);
  protected readonly stats = signal<Stats | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly canLogs = this.access.can('can_view_audit_logs');
  protected readonly canSignIns = this.access.canAny(['can_view_login_history', 'can_view_audit_logs']);
  protected readonly canErrors = this.access.can('can_view_endpoint_logs');

  constructor() {
    this.api.one<Stats>(AUDIT_STATS).then(s => this.stats.set(s), e => this.error.set(errorMessage(e)));
  }

  protected go(section: string): void { void this.router.navigate(['/admin/audit', section]); }
}
