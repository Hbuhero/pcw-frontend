import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {RouterLink, RouterLinkActive, RouterOutlet} from '@angular/router';
import {AccessService} from '../../services/access.service';
import {ADMIN_STYLES} from '../../shared/components/admin/admin.styles';

/** Workflows: the designs, and the records moving through them. */
@Component({
  selector: 'pcw-workflows-area-page',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="section-nav" aria-label="Workflow sections">
      @if (access.can('can_view_workflows')) { <a routerLink="designs" routerLinkActive="active" ariaCurrentWhenActive="page">Designs</a> }
      @if (access.can('can_view_workflow_executions')) { <a routerLink="activity" routerLinkActive="active" ariaCurrentWhenActive="page">Activity</a> }
    </nav>
    <router-outlet/>
  `,
  styles: [ADMIN_STYLES],
})
export class WorkflowsAreaPage {
  protected readonly access = inject(AccessService);
}
