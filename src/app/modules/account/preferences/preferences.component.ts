import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {MatSlideToggle, MatSlideToggleChange} from '@angular/material/slide-toggle';
import {GraphqlService} from '../../../services/graphql.service';
import {firstResult} from '../../../store/base.entity';
import {NotificationService} from '../../../services/notification.service';
import {MY_NOTIFICATION_PREFERENCES, SET_MY_NOTIFICATION_PREFERENCE} from '../../../store/entities/account/account.graphql';

type Channel = 'EMAIL' | 'SMS' | 'INAPP';
interface Preference { category: string; name: string; description: string; channel: Channel; enabled: boolean; }
interface ChannelGroup { key: Channel; label: string; hint: string; items: Preference[]; }

const CHANNELS: Array<Omit<ChannelGroup, 'items'>> = [
  {key: 'INAPP', label: 'In app', hint: 'Shown under the bell in Portico.'},
  {key: 'EMAIL', label: 'Email', hint: 'Sent to the address on your profile.'},
  {key: 'SMS', label: 'SMS', hint: 'Sent to the phone number on your profile.'},
];

/**
 * The notifications a person may turn off, grouped by the channel that carries them. The backend sends
 * only real choices: required notices (security, account) and channels a notification never uses are
 * left out, so every switch here changes something.
 */
@Component({
  selector: 'pcw-preferences-page',
  standalone: true,
  imports: [MatSlideToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './preferences.component.html',
  styleUrl: './preferences.component.scss',
})
export class PreferencesComponent {
  private readonly graphqlService = inject(GraphqlService);
  private readonly toast = inject(NotificationService);
  protected readonly preferences = signal<Preference[]>([]);
  protected readonly loading = signal(true); protected readonly error = signal<string | null>(null);
  protected readonly saving = signal<string | null>(null);
  /** Channels in a fixed order; one with nothing to choose is left out. */
  protected readonly groups = computed<ChannelGroup[]>(() => CHANNELS
    .map(channel => ({...channel, items: this.preferences().filter(pref => pref.channel === channel.key)}))
    .filter(group => group.items.length));

  constructor() { void this.load(); }

  protected key(pref: Preference): string { return `${pref.category}:${pref.channel}`; }

  protected async load(): Promise<void> {
    this.loading.set(true); this.error.set(null);
    try {
      const result = firstResult<Preference[]>((await this.graphqlService.query({query: MY_NOTIFICATION_PREFERENCES}))?.data);
      if (result?.status) this.preferences.set(result.dataList ?? []); else this.error.set(result?.message ?? 'Preferences could not be loaded.');
    } finally { this.loading.set(false); }
  }

  /** Optimistic: the switch moves at once and moves back if the save is refused. */
  protected async toggle(pref: Preference, change: MatSlideToggleChange): Promise<void> {
    const key = this.key(pref), enabled = change.checked;
    this.saving.set(key);
    this.setEnabled(key, enabled);
    try {
      const response: any = await this.graphqlService.mutate({
        mutation: SET_MY_NOTIFICATION_PREFERENCE, variables: {input: {category: pref.category, channel: pref.channel, enabled}},
      });
      const result = firstResult(response?.data);
      if (!result?.status) {
        this.setEnabled(key, !enabled);
        // The bound value may not change from Angular's point of view, so put the switch back by hand.
        change.source.checked = !enabled;
        this.toast.errorMessage(result?.message ?? 'The preference could not be saved.');
      }
    } finally { this.saving.set(null); }
  }

  private setEnabled(key: string, enabled: boolean): void {
    this.preferences.update(list => list.map(p => this.key(p) === key ? {...p, enabled} : p));
  }
}
