import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {ApiService, errorMessage} from '../../../services/api.service';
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
  private readonly api = inject(ApiService);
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
    try { this.preferences.set(await this.api.list<Preference>(MY_NOTIFICATION_PREFERENCES)); }
    catch (e) { this.error.set(errorMessage(e)); } finally { this.loading.set(false); }
  }

  protected async toggle(pref: Preference, box: HTMLInputElement): Promise<void> {
    const key = this.key(pref), enabled = box.checked;
    this.saving.set(key);
    this.preferences.update(list => list.map(p => this.key(p) === key ? {...p, enabled} : p));
    try {
      await this.api.run(SET_MY_NOTIFICATION_PREFERENCE, {input: {category: pref.category, channel: pref.channel, enabled}});
    } catch (e) {
      // The binding value is unchanged from Angular's point of view, so put the box back by hand.
      this.preferences.update(list => list.map(p => this.key(p) === key ? {...p, enabled: !enabled} : p));
      box.checked = !enabled;
      this.toast.errorSnackbar(errorMessage(e));
    } finally { this.saving.set(null); }
  }
}
