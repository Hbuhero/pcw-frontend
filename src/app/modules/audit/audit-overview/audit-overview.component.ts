import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {Router} from '@angular/router';
import {CounterCardComponent} from '../../../shared/components/counter-card/counter-card.component';
import {GraphqlService} from '../../../services/graphql.service';
import {AuthService} from '../../../services/auth.service';
import {AUDIT_STATS} from '../../../store/entities/audit-log/audit-log.graphql';
import {AuditStats} from '../../../store/entities/audit-log/audit-log.model';

@Component({
  selector: 'pcw-audit-overview-page',
  standalone: true,
  imports: [CounterCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './audit-overview.component.html',
  styleUrl: './audit-overview.component.scss',
})
export class AuditOverviewComponent {
  private readonly graphqlService = inject(GraphqlService);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  protected readonly stats = signal<AuditStats | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly canLogs = this.auth.hasPermission('can_view_audit_logs');
  protected readonly canSignIns = this.auth.hasPermission(['can_view_login_history', 'can_view_audit_logs']);
  protected readonly canErrors = this.auth.hasPermission('can_view_endpoint_logs');

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    const response: any = await this.graphqlService.query({query: AUDIT_STATS});
    const result = response?.data?.getAuditStats;
    if (result?.status) this.stats.set(result.data);
    else this.error.set(result?.message ?? 'The figures could not be loaded.');
  }

  protected go(section: string): void { void this.router.navigate(['/admin/audit', section]); }
}
