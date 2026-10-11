import {ChangeDetectionStrategy, Component} from '@angular/core';
import {NoDataComponent} from '../../shared/ui';

/**
 * Landing screen for a fresh eAttendance installation. No hardcoded records, charts or role data:
 * it only says the shell is up and points modules to the shared UI kit in src/app/shared/ui.
 */
@Component({
  selector: 'ea-home-page',
  standalone: true,
  imports: [NoDataComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ea-no-data icon="grid" kicker="YOUR DESK IS READY" title="No modules yet"
                body="This shell has no hardcoded screens or data. Build each module on the shared UI kit
                      (ea-button, ea-form fields, ea-data-table, ea-drawer, ea-confirmation-dialog, …)
                      and register its navigation through EaNavigationService."
                [actionLabel]="null"/>
  `,
  styles: [`:host { display: block; animation: fadeIn var(--dur-view) ease-out; }`],
})
export class HomePage {
}