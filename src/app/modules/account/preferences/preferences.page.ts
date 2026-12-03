import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {ApiService, errorMessage} from '../../../services/api.service';
import {NotificationService} from '../../../services/notification.service';
import {ADMIN_STYLES} from '../../../shared/components/admin/admin.styles';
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
  template: `
    <section class="card" aria-labelledby="prefs-heading">
      <header><div><h2 id="prefs-heading">Notifications</h2><p>Choose how Portico tells you about each kind of event.</p></div></header>
      @if (loading()) {
        <p class="muted">Loading…</p>
      } @else if (error()) {
        <p class="server-error" role="alert">{{ error() }} <button type="button" class="link" (click)="load()">Retry</button></p>
      } @else if (!rows().length) {
        <p class="muted">There are no notification categories to configure.</p>
      } @else {
        <div class="matrix" role="table" aria-label="Notification preferences">
          <div class="row head" role="row">
            <span role="columnheader">Category</span>
            @for (channel of channels; track channel.key) { <span role="columnheader" class="cell">{{ channel.label }}</span> }
          </div>
          @for (row of rows(); track row.category) {
            <div class="row" role="row">
              <span role="rowheader" class="name"><strong>{{ row.name }}</strong>@if (row.description) { <small>{{ row.description }}</small> }</span>
              @for (channel of channels; track channel.key) {
                <span role="cell" class="cell">
                  @if (row.cells[channel.key]; as pref) {
                    <input type="checkbox" [checked]="pref.enabled" [disabled]="pref.mandatory || saving() === key(pref)"
                           [attr.aria-label]="row.name + ' by ' + channel.label + (pref.mandatory ? ' (required)' : '')"
                           [title]="pref.mandatory ? 'Required: this notification is always sent.' : ''"
                           (change)="toggle(pref, $any($event.target))"/>
                  } @else { <span class="muted" aria-label="Not available">—</span> }
                </span>
              }
            </div>
          }
        </div>
      }
    </section>
  `,
  styles: [ADMIN_STYLES, `
    .matrix { display:grid; border:1px solid var(--color-border); border-radius:8px; overflow:hidden; }
    .row { display:grid; grid-template-columns:minmax(0,1fr) repeat(3, 88px); align-items:center; gap:8px; padding:12px 16px; border-top:1px solid var(--color-border); }
    .row.head { border-top:0; background:var(--color-surface-subtle); font-size:12px; font-weight:600; color:var(--color-text-secondary); text-transform:uppercase; letter-spacing:.04em; }
    .name { display:grid; gap:2px; min-width:0; } .name small { color:var(--color-text-secondary); font-size:13px; }
    .cell { display:flex; justify-content:center; }
    input[type=checkbox] { width:20px; height:20px; accent-color:var(--color-accent-ink); cursor:pointer; }
    input[type=checkbox]:disabled { cursor:not-allowed; }
    .link { border:0; background:none; color:var(--color-accent-ink); cursor:pointer; padding:0; font:inherit; text-decoration:underline; }
    @media (max-width:599px) { .row { grid-template-columns:minmax(0,1fr) repeat(3, 52px); padding:12px; } }
  `],
})
export class PreferencesPage {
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
