import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormControl, FormRecord, ReactiveFormsModule, ValidatorFn, Validators} from '@angular/forms';
import {MatButtonModule} from '@angular/material/button';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import {MatInputModule} from '@angular/material/input';
import {MatSelectModule} from '@angular/material/select';
import {MatSlideToggleModule} from '@angular/material/slide-toggle';
import {SearchFieldComponent} from '../../../shared/components/search-field/search-field.component';
import {StatusChipComponent} from '../../../shared/components/status-chip/status-chip.component';
import {FieldErrorPipe} from '../../../shared/pipes/field-error.pipe';
import {AppValidators} from '../../../shared/validators/input-validators';
import {numberValidator} from '../../../shared/validators/number.validator';
import {GraphqlService} from '../../../services/graphql.service';
import {firstResult} from '../../../store/base.entity';
import {AuthService} from '../../../services/auth.service';
import {NotificationService} from '../../../services/notification.service';
import {RESET_SYSTEM_SETTING, SYSTEM_SETTINGS, UPDATE_SYSTEM_SETTING} from '../../../store/entities/system-setting/system-setting.graphql';
import {Draft, fromDraft, SystemSetting, toDraft} from '../../../store/entities/system-setting/system-setting.model';

/** The validators a setting's type implies. The backend checks again; these only save a round trip. */
function validatorsFor(s: SystemSetting): ValidatorFn[] {
  switch (s.type) {
    case 'INTEGER': return [Validators.required, numberValidator({integer: true, min: s.minimum ?? undefined, max: s.maximum ?? undefined})];
    case 'EMAIL': return [AppValidators.email];
    case 'URL': return [AppValidators.domain];
    default: return [];
  }
}

/**
 * Runtime settings from every app's settings catalogue, grouped as the backend groups them. Each
 * setting is its own control in one FormRecord and saves on its own; a rejected value shows the
 * backend's message under the field as a `server` error.
 */
@Component({
  selector: 'pcw-system-settings-page',
  standalone: true,
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatSlideToggleModule,
    SearchFieldComponent, StatusChipComponent, FieldErrorPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './system-settings.component.html',
  styleUrl: './system-settings.component.scss',
})
export class SystemSettingsComponent {
  private readonly graphqlService = inject(GraphqlService);
  private readonly auth = inject(AuthService);
  private readonly notificationService = inject(NotificationService);

  protected readonly settings = signal<SystemSetting[]>([]);
  protected readonly controls = new FormRecord<FormControl<Draft>>({});
  protected readonly filter = signal('');
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal<string | null>(null);
  protected readonly canManage = computed(() => this.auth.hasPermission('can_manage_system_settings'));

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
      const response: any = await this.graphqlService.query({query: SYSTEM_SETTINGS});
      const result = response?.data?.getSystemSettings;
      if (!result?.status) { this.error.set(result?.message ?? 'Settings could not be loaded.'); return; }
      const list: SystemSetting[] = result.dataList ?? [];
      for (const s of list) {
        const control = new FormControl<Draft>(toDraft(s), {nonNullable: true, validators: validatorsFor(s)});
        if (!this.canManage()) control.disable();
        this.controls.setControl(s.key, control);
      }
      this.settings.set(list);
    } finally { this.loading.set(false); }
  }

  protected control(s: SystemSetting): FormControl<Draft> { return this.controls.controls[s.key]; }
  protected dirty(s: SystemSetting): boolean { return this.control(s).value !== toDraft(s); }
  protected discard(s: SystemSetting): void { this.control(s).reset(toDraft(s)); }

  protected async save(s: SystemSetting): Promise<void> {
    const control = this.control(s);
    control.markAsTouched();
    if (control.invalid) return;
    const {value, error} = fromDraft(s, control.value);
    if (error) { control.setErrors({server: error}); return; }
    await this.apply(s.key, UPDATE_SYSTEM_SETTING, {key: s.key, value});
  }
  protected async reset(s: SystemSetting): Promise<void> {
    await this.apply(s.key, RESET_SYSTEM_SETTING, {key: s.key});
  }

  /** Save or reset one setting; a rejected value shows the backend's message under its field. */
  private async apply(key: string, mutation: unknown, variables: Record<string, unknown>): Promise<void> {
    this.busy.set(key);
    const control = this.controls.controls[key];
    try {
      const response: any = await this.graphqlService.mutate({mutation, variables});
      const result = firstResult<SystemSetting>(response?.data);
      if (result?.status && result.data) {
        const saved = result.data;
        this.settings.update(list => list.map(s => s.key === key ? saved : s));
        control.reset(toDraft(saved));
        this.notificationService.successMessage(result.message);
      } else {
        control.setErrors({server: result?.message}); control.markAsTouched();
        this.notificationService.errorMessage(result?.message ?? '');
      }
    } finally { this.busy.set(null); }
  }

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
