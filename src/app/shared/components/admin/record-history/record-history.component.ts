import {ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked} from '@angular/core';
import {GraphqlService} from '../../../../services/graphql.service';
import {firstResult} from '../../../../store/base.entity';
import {dateTime} from '../../../helpers/format';
import {RECORD_HISTORY} from '../../../../store/entities/audit-log/audit-log.graphql';
import {ChangesComponent} from '../changes/changes.component';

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
  templateUrl: './record-history.component.html',
  styleUrl: './record-history.component.scss',
})
export class RecordHistoryComponent {
  private readonly graphqlService = inject(GraphqlService);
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
    try {
      const response = await this.graphqlService.query({query: RECORD_HISTORY, variables: {entity, objectUid}});
      const result = firstResult<HistoryEntry[]>(response?.data);
      if (result?.status) this.entries.set((result.dataList ?? []).filter(Boolean));
      else this.error.set(result?.message || 'The history could not be loaded.');
    } catch { this.error.set('The server could not be reached. Try again.'); } finally { this.loading.set(false); }
  }
}
