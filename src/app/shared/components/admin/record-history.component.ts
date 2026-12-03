import {ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked} from '@angular/core';
import {ApiService, errorMessage} from '../../../services/api.service';
import {dateTime} from '../../helpers/format';
import {RECORD_HISTORY} from '../../../store/entities/audit/audit.graphql';
import {ChangesComponent} from './changes.component';

interface HistoryEntry { uid: string; actorName: string; actorEmail: string; action: string; changes: unknown; createdAt: string; ipAddress: string | null; }

/**
 * Everything that happened to one record, oldest first (getRecordHistory). Drop it into any
 * detail page: `<pcw-record-history entity="users.User" [objectUid]="user.uid"/>`. Needs
 * can_view_audit_logs; without it the panel says so instead of failing.
 */
@Component({
  selector: 'pcw-record-history',
  standalone: true,
  imports: [ChangesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <p class="muted">Loading history…</p>
    } @else if (error()) {
      <p class="error" role="alert">{{ error() }}</p>
    } @else if (!entries().length) {
      <p class="muted">No changes recorded for this record.</p>
    } @else {
      <ol class="timeline">
        @for (entry of entries(); track entry.uid) {
          <li>
            <details>
              <summary>
                <strong>{{ entry.action }}</strong>
                <span>by {{ entry.actorName || entry.actorEmail || 'the system' }}</span>
                <time [attr.datetime]="entry.createdAt">{{ dateTime(entry.createdAt) }}</time>
              </summary>
              <pcw-changes [changes]="$any(entry.changes)"/>
            </details>
          </li>
        }
      </ol>
    }
  `,
  styles: [`
    :host { display:block; } .muted { margin:0; color:var(--color-text-secondary); } .error { margin:0; color:var(--color-danger); }
    .timeline { list-style:none; margin:0; padding:0 0 0 16px; border-left:2px solid var(--color-border); display:grid; gap:12px; }
    li { position:relative; } li::before { content:''; position:absolute; left:-22px; top:7px; width:10px; height:10px; border-radius:50%; background:var(--color-accent-ink); }
    summary { display:flex; flex-wrap:wrap; gap:4px 8px; align-items:baseline; cursor:pointer; font-size:14px; }
    summary span, time { color:var(--color-text-secondary); font-size:13px; }
    details[open] summary { margin-bottom:8px; }
  `],
})
export class RecordHistoryComponent {
  private readonly api = inject(ApiService);
  /** Model label, e.g. "users.User" (matched without regard to case). */
  readonly entity = input.required<string>();
  readonly objectUid = input.required<string>();
  protected readonly entries = signal<HistoryEntry[]>([]);
  protected readonly loading = signal(true); protected readonly error = signal<string | null>(null);
  protected readonly dateTime = dateTime;

  constructor() {
    effect(() => {
      const entity = this.entity(), objectUid = this.objectUid();
      untracked(() => void this.load(entity, objectUid));
    });
  }

  private async load(entity: string, objectUid: string): Promise<void> {
    this.loading.set(true); this.error.set(null);
    try { this.entries.set(await this.api.list<HistoryEntry>(RECORD_HISTORY, {entity, objectUid})); }
    catch (e) { this.error.set(errorMessage(e)); } finally { this.loading.set(false); }
  }
}
