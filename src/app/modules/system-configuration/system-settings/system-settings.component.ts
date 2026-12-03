import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, CheckboxComponent, InputComponent, SearchFieldComponent, SelectComponent, SelectOption, StatusChipComponent, TextareaComponent,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {RESET_SYSTEM_SETTING, SYSTEM_SETTINGS, UPDATE_SYSTEM_SETTING} from '../../../store/entities/system-configuration/settings.graphql';

export type SettingType = 'BOOLEAN' | 'INTEGER' | 'STRING' | 'TEXT' | 'CHOICE' | 'LIST' | 'EMAIL' | 'URL';
export interface SystemSetting {
  key: string; group: string; name: string; description: string; type: SettingType; value: unknown; defaultValue: unknown;
  isChanged: boolean; choices: string[] | null; minimum: number | null; maximum: number | null; public: boolean;
}
type Draft = string | boolean;

/** What the editor holds for a value: text for everything but yes/no; a list is one item per line. */
export function toDraft(setting: SystemSetting, value: unknown = setting.value): Draft {
  if (setting.type === 'BOOLEAN') return !!value;
  if (setting.type === 'LIST') return Array.isArray(value) ? value.join('\n') : String(value ?? '');
  return value === null || value === undefined ? '' : String(value);
}

/** The value to send, or an error to show. The backend validates again; this only saves a round trip. */
export function fromDraft(setting: SystemSetting, draft: Draft): {value?: unknown; error?: string} {
  switch (setting.type) {
    case 'BOOLEAN': return {value: !!draft};
    case 'LIST': return {value: String(draft).split(/[\n,]/).map(item => item.trim()).filter(Boolean)};
    case 'INTEGER': {
      const text = String(draft).trim();
      if (!/^-?\d+$/.test(text)) return {error: 'Enter a whole number.'};
      const value = Number(text);
      if (setting.minimum !== null && value < setting.minimum) return {error: `Use ${setting.minimum} or more.`};
      if (setting.maximum !== null && value > setting.maximum) return {error: `Use ${setting.maximum} or less.`};
      return {value};
    }
    default: return {value: String(draft).trim()};
  }
}

/** Runtime settings from every app's settings catalogue, grouped as the backend groups them. */
@Component({
  selector: 'pcw-system-settings-page',
  standalone: true,
  imports: [FormsModule, ButtonComponent, CheckboxComponent, InputComponent, SearchFieldComponent, SelectComponent, StatusChipComponent, TextareaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './system-settings.component.html',
  styleUrl: './system-settings.component.scss',
})
export class SystemSettingsComponent {
  private readonly api = inject(ApiService);
  private readonly access = inject(AccessService);
  private readonly toast = inject(NotificationService);

  protected readonly settings = signal<SystemSetting[]>([]);
  protected readonly drafts = signal<Record<string, Draft>>({});
  protected readonly errors = signal<Record<string, string>>({});
  protected readonly filter = signal('');
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal<string | null>(null);
  protected readonly canManage = computed(() => this.access.can('can_manage_system_settings'));

  protected readonly groups = computed(() => {
    const term = this.filter().trim().toLowerCase();
    const byGroup = new Map<string, SystemSetting[]>();
    for (const s of this.settings()) {
      if (term && !`${s.name} ${s.description} ${s.key} ${s.group}`.toLowerCase().includes(term)) continue;
      byGroup.set(s.group || 'General', [...(byGroup.get(s.group || 'General') ?? []), s]);
    }
    return [...byGroup].map(([name, settings]) => ({name, settings}));
  });

  constructor() { void this.load(); }

  private async load(): Promise<void> {
    try {
      const list = await this.api.list<SystemSetting>(SYSTEM_SETTINGS);
      this.settings.set(list); this.drafts.set(Object.fromEntries(list.map(s => [s.key, toDraft(s)])));
    } catch (e) { this.error.set(errorMessage(e)); } finally { this.loading.set(false); }
  }

  protected edit(key: string, value: Draft): void {
    this.drafts.update(d => ({...d, [key]: value}));
    if (this.errors()[key]) this.errors.update(({[key]: _, ...rest}) => rest);
  }
  protected dirty(s: SystemSetting): boolean { return this.drafts()[s.key] !== toDraft(s); }
  protected discard(s: SystemSetting): void { this.edit(s.key, toDraft(s)); }

  protected async save(s: SystemSetting): Promise<void> {
    const {value, error} = fromDraft(s, this.drafts()[s.key]);
    if (error) { this.errors.update(e => ({...e, [s.key]: error})); return; }
    await this.apply(s.key, () => this.api.run<SystemSetting>(UPDATE_SYSTEM_SETTING, {key: s.key, value}));
  }
  protected async reset(s: SystemSetting): Promise<void> {
    await this.apply(s.key, () => this.api.run<SystemSetting>(RESET_SYSTEM_SETTING, {key: s.key}));
  }

  private async apply(key: string, call: () => Promise<{data: SystemSetting; message: string}>): Promise<void> {
    this.busy.set(key);
    try {
      const {data, message} = await call();
      this.settings.update(list => list.map(s => s.key === key ? data : s));
      this.edit(key, toDraft(data)); this.toast.successSnackbar(message);
    } catch (e) { this.errors.update(errs => ({...errs, [key]: errorMessage(e)})); this.toast.errorSnackbar(errorMessage(e)); }
    finally { this.busy.set(null); }
  }

  protected choices(s: SystemSetting): SelectOption<string>[] { return (s.choices ?? []).map(c => ({value: c, label: c})); }
  protected inputType(s: SystemSetting): string { return s.type === 'INTEGER' ? 'number' : s.type === 'EMAIL' ? 'email' : s.type === 'URL' ? 'url' : 'text'; }
  protected range(s: SystemSetting): string | null {
    if (s.type !== 'INTEGER') return null;
    if (s.minimum !== null && s.maximum !== null) return `Between ${s.minimum} and ${s.maximum}.`;
    return s.minimum !== null ? `At least ${s.minimum}.` : s.maximum !== null ? `At most ${s.maximum}.` : null;
  }
  protected shown(s: SystemSetting, value: unknown): string {
    if (s.type === 'BOOLEAN') return value ? 'On' : 'Off';
    if (Array.isArray(value)) return value.length ? value.join(', ') : 'none';
    return value === '' || value === null || value === undefined ? 'blank' : String(value);
  }
}
