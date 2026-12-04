import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {GraphqlService} from '../../../services/graphql.service';
import {firstResult} from '../../../store/base.entity';
import {NotificationService} from '../../../services/notification.service';
import {MY_NOTIFICATION_PREFERENCES, SET_MY_NOTIFICATION_PREFERENCE} from '../../../store/entities/account/account.graphql';

type Channel = 'EMAIL' | 'SMS' | 'INAPP';
interface Preference { category: string; name: string; description: string; channel: Channel; mandatory: boolean; enabled: boolean; }
interface CategoryRow { category: string; name: string; description: string; cells: Partial<Record<Channel, Preference>>; }

const CHANNELS: Array<{key: Channel; label: string}> = [{key: 'INAPP', label: 'In app'}, {key: 'EMAIL', label: 'Email'}, {key: 'SMS', label: 'SMS'}];

/** Which notifications reach the person, per category and channel. Mandatory ones can't be turned off. */
@Component({
  selector: 'pcw-preferences-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './preferences.component.html',
  styleUrl: './preferences.component.scss',
})
export class PreferencesComponent {
  private readonly graphqlService = inject(GraphqlService);
  private readonly toast = inject(NotificationService);
  protected readonly channels = CHANNELS;
  protected readonly preferences = signal<Preference[]>([]);
  protected readonly loading = signal(true); protected readonly error = signal<string | null>(null);
  protected readonly saving = signal<string | null>(null);
  protected readonly rows = computed<CategoryRow[]>(() => {
    const rows = new Map<string, CategoryRow>();
    for (const pref of this.preferences()) {
      const row = rows.get(pref.category) ?? {category: pref.category, name: pref.name || pref.category, description: pref.description, cells: {}};
      row.cells[pref.channel] = pref; rows.set(pref.category, row);
    }
    return [...rows.values()];
  });

  constructor() { void this.load(); }

  protected key(pref: Preference): string { return `${pref.category}:${pref.channel}`; }

  protected async load(): Promise<void> {
    this.loading.set(true); this.error.set(null);
    try {
      const result = firstResult<Preference[]>((await this.graphqlService.query({query: MY_NOTIFICATION_PREFERENCES}))?.data);
      if (result?.status) this.preferences.set(result.dataList ?? []); else this.error.set(result?.message ?? 'Preferences could not be loaded.');
    } finally { this.loading.set(false); }
  }

  protected async toggle(pref: Preference, box: HTMLInputElement): Promise<void> {
    const key = this.key(pref), enabled = box.checked;
    this.saving.set(key);
    this.preferences.update(list => list.map(p => this.key(p) === key ? {...p, enabled} : p));
    try {
      const response: any = await this.graphqlService.mutate({
        mutation: SET_MY_NOTIFICATION_PREFERENCE, variables: {input: {category: pref.category, channel: pref.channel, enabled}},
      });
      const result = firstResult(response?.data);
      if (!result?.status) {
        // The binding value is unchanged from Angular's point of view, so put the box back by hand.
        this.preferences.update(list => list.map(p => this.key(p) === key ? {...p, enabled: !enabled} : p));
        box.checked = !enabled;
        this.toast.errorMessage(result?.message ?? 'The preference could not be saved.');
      }
    } finally { this.saving.set(null); }
  }
}
