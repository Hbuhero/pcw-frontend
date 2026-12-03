import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';
import {enumLabel} from '../../helpers/format';

type Change = {from?: unknown; to?: unknown} | unknown;

/** An audit entry's `changes` ({field: {from, to}}) as a field / before / after table. */
@Component({
  selector: 'pcw-changes',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (rows().length) {
      <table>
        <thead><tr><th scope="col">Field</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
        <tbody>
          @for (row of rows(); track row.field) {
            <tr><th scope="row">{{ row.label }}</th><td class="from">{{ row.from }}</td><td class="to">{{ row.to }}</td></tr>
          }
        </tbody>
      </table>
    } @else { <p class="none">No field changes recorded.</p> }
  `,
  styles: [`
    table { width:100%; border-collapse:collapse; font-size:13px; line-height:18px; table-layout:fixed; }
    th, td { padding:6px 8px; text-align:left; vertical-align:top; border-top:1px solid var(--color-border); overflow-wrap:anywhere; }
    thead th { border-top:0; color:var(--color-text-secondary); font-weight:600; font-size:12px; }
    tbody th { font-weight:500; width:30%; } .from { color:var(--color-text-secondary); text-decoration:line-through; text-decoration-color:var(--color-border); }
    .none { margin:0; color:var(--color-text-secondary); font-size:13px; }
  `],
})
export class ChangesComponent {
  readonly changes = input<Record<string, Change> | string | null | undefined>(null);
  protected readonly rows = computed(() => {
    let value = this.changes();
    if (typeof value === 'string') { try { value = JSON.parse(value) as Record<string, Change>; } catch { return []; } }
    return Object.entries(value ?? {}).map(([field, change]) => {
      const pair = change && typeof change === 'object' && ('from' in change || 'to' in change) ? change as {from?: unknown; to?: unknown} : {to: change};
      return {field, label: enumLabel(field.replace(/_id$/, '')), from: show(pair.from), to: show(pair.to)};
    });
  });
}

function show(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}
