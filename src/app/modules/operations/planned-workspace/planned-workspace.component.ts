import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {EmptyDataComponent} from '../../../shared/components/empty-data/empty-data.component';

/** Honest P1 destinations for areas whose detailed UI and server contract are later phases. */
@Component({
  selector: 'pcw-planned-workspace', standalone: true, imports: [RouterLink, EmptyDataComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './planned-workspace.component.html',
  styleUrl: './planned-workspace.component.scss',
})
export class PlannedWorkspaceComponent {
  private readonly route = inject(ActivatedRoute);
  protected readonly title = this.route.snapshot.data['planned'] === 'invoices' ? 'Invoice workspace' : 'Maintenance workspace';
  protected readonly description = this.route.snapshot.data['planned'] === 'invoices'
    ? 'Financial records and actions will appear here only after authoritative calculations and access rules are available.'
    : 'Scheduling and equipment-service history will appear here when the maintenance workflow is implemented.';
}
