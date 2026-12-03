import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {Router} from '@angular/router';
import {CounterCardComponent} from '../../../shared/components/counter-card/counter-card.component';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {AUDIT_STATS} from '../../../store/entities/audit/audit.graphql';

interface Stats { actionsToday: number; actionsTotal: number; actorsToday: number; loginsToday: number; failedLoginsToday: number; errorsToday: number; unresolvedErrors: number; }

@Component({
  selector: 'pcw-audit-overview-page',
  standalone: true,
  imports: [CounterCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './audit-overview.component.html',
  styleUrl: './audit-overview.component.scss',
})
export class AuditOverviewComponent {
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
