import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {EmptyDataComponent} from '../../shared/ui/feedback/feedback.components';

/** Honest P1 destinations for areas whose detailed UI and server contract are later phases. */
@Component({
  selector: 'pcw-planned-workspace', standalone: true, imports: [RouterLink, EmptyDataComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="surface" aria-labelledby="planned-title">
      <span class="eyebrow">WORKSPACE ROADMAP</span>
      <h2 id="planned-title">{{ title }}</h2>
      <p>{{ description }}</p>
      <ea-empty-data title="No live records on this page yet"
        body="This destination is part of the new navigation. Its register and actions will be added after the relevant contract is confirmed."/>
      <a routerLink="/dashboard">Return to Dashboard</a>
    </section>
  `,
  styles: [`
    :host { display:block; }
    .surface { max-width:760px; padding:32px; border:1px solid var(--color-border); border-radius:var(--radius-panel); background:var(--color-surface); }
    .eyebrow { display:block; color:var(--color-accent-ink); font-size:12px; font-weight:700; letter-spacing:.08em; }
    h2 { margin:8px 0 10px; font-size:24px; line-height:1.25; }
    p { color:var(--color-text-secondary); line-height:1.55; margin:0 0 24px; }
    a { display:inline-flex; align-items:center; min-height:44px; margin-top:20px; font-weight:600; }
    @media(max-width:767px) { .surface { padding:20px; } }
  `],
})
export class PlannedWorkspacePage {
  private readonly route = inject(ActivatedRoute);
  protected readonly title = this.route.snapshot.data['planned'] === 'invoices' ? 'Invoice workspace' : 'Maintenance workspace';
  protected readonly description = this.route.snapshot.data['planned'] === 'invoices'
    ? 'Financial records and actions will appear here only after authoritative calculations and access rules are available.'
    : 'Scheduling and equipment-service history will appear here when the maintenance workflow is implemented.';
}
