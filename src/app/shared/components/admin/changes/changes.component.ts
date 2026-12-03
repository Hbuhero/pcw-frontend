import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';
import {enumLabel} from '../../../helpers/format';

type Change = {from?: unknown; to?: unknown} | unknown;

/** An audit entry's `changes` ({field: {from, to}}) as a field / before / after table. */
@Component({
  selector: 'pcw-changes',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './changes.component.html',
  styleUrl: './changes.component.scss',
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
