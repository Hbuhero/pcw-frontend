import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, CheckboxComponent, ConfirmService, DialogComponent, EmptyDataComponent, InputComponent, ModalHeaderComponent, SelectComponent,
  SelectOption, StatusChipComponent, TextareaComponent,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {NotificationService} from '../../../services/notification.service';
import {editor} from '../../../shared/components/admin/editor';
import {
  CREATE_SMS_CONFIGURATION, DELETE_SMS_CONFIGURATION, SMS_CONFIGURATIONS, SMS_PROVIDERS, TEST_SMS_CONFIGURATION, UPDATE_SMS_CONFIGURATION,
} from '../../../store/entities/system-configuration/messaging.graphql';

interface SmsGateway {
  uid: string; name: string; provider: string; apiUrl: string; senderId: string; systemId: string; serviceCode: string; username: string;
  isDefault: boolean; hasApiKey: boolean; isReady: boolean; envFallbacks: string[]; missingSettings: string[];
}
interface Provider { key: string; name: string; requiredSettings: string[]; }
const blank = () => ({name: '', provider: '', apiUrl: '', apiKey: '', senderId: '', systemId: '', serviceCode: '', username: '', isDefault: false});
/** Gateway fields in the order the form shows them; the key is the backend's setting name. */
const FIELDS = [
  {key: 'api_url', field: 'apiUrl', label: 'API URL', type: 'url'},
  {key: 'api_key', field: 'apiKey', label: 'API key', type: 'password'},
  {key: 'sender_id', field: 'senderId', label: 'Sender ID', type: 'text'},
  {key: 'system_id', field: 'systemId', label: 'System ID', type: 'text'},
  {key: 'service_code', field: 'serviceCode', label: 'Service code', type: 'text'},
] as const;

/** SMS gateways. A blank gateway setting falls back to the SMS_* environment value. */
@Component({
  selector: 'pcw-sms-gateways-page',
  standalone: true,
  imports: [FormsModule, ButtonComponent, CheckboxComponent, DialogComponent, EmptyDataComponent, InputComponent, ModalHeaderComponent, SelectComponent,
    StatusChipComponent, TextareaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sms-gateways.component.html',
  styleUrl: './sms-gateways.component.scss',
})
export class SmsGatewaysComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);

  protected readonly gateways = signal<SmsGateway[]>([]);
  protected readonly providers = signal<Provider[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal<string | null>(null);
  protected readonly edit = editor(blank);
  protected readonly fields = FIELDS;
  protected readonly providerOptions = computed<SelectOption<string>[]>(() => this.providers().map(p => ({value: p.key, label: p.name})));
  protected readonly testing = signal<SmsGateway | null>(null);
  protected testPhone = ''; protected testMessage = '';
  protected readonly testTried = signal(false); protected readonly sending = signal(false);

  constructor() { void this.load(); }

  private async load(): Promise<void> {
    try {
      const [gateways, providers] = await Promise.all([this.api.list<SmsGateway>(SMS_CONFIGURATIONS), this.api.list<Provider>(SMS_PROVIDERS)]);
      this.gateways.set(gateways); this.providers.set(providers); this.error.set(null);
    } catch (e) { this.error.set(errorMessage(e)); } finally { this.loading.set(false); }
  }

  protected providerName(key: string): string { return this.providers().find(p => p.key === key)?.name ?? key; }
  protected hint(key: string): string | null {
    const required = this.providers().find(p => p.key === this.edit.form.provider)?.requiredSettings ?? [];
    const saved = key === 'api_key' && this.gateways().find(g => g.uid === this.edit.uid())?.hasApiKey;
    return [required.includes(key) ? 'Needed by this provider; blank uses the environment value.' : null, saved ? 'Saved. Leave blank to keep it.' : null]
      .filter(Boolean).join(' ') || null;
  }

  protected create(): void { this.edit.start(null, {provider: this.providers()[0]?.key ?? ''}); }
  protected open(g: SmsGateway): void {
    this.edit.start(g.uid, {name: g.name, provider: g.provider, apiUrl: g.apiUrl, senderId: g.senderId, systemId: g.systemId,
      serviceCode: g.serviceCode, username: g.username, isDefault: g.isDefault});
  }

  protected async save(): Promise<void> {
    const f = this.edit.form; const uid = this.edit.uid();
    const saved = await this.edit.submit(!!f.name.trim() && !!f.provider, () => this.api.run(uid ? UPDATE_SMS_CONFIGURATION : CREATE_SMS_CONFIGURATION, {input: {
      ...(uid ? {uid} : {}), name: f.name.trim(), provider: f.provider, apiUrl: f.apiUrl.trim(), senderId: f.senderId.trim(), systemId: f.systemId.trim(),
      serviceCode: f.serviceCode.trim(), username: f.username.trim(), ...(f.apiKey ? {apiKey: f.apiKey} : {}), isDefault: f.isDefault,
    }}));
    if (saved) { this.toast.successSnackbar('SMS gateway saved.'); await this.load(); }
  }

  protected async remove(g: SmsGateway): Promise<void> {
    if (!await this.confirm.ask({title: `Delete ${g.name}?`, tone: 'rose', confirmLabel: 'Delete'})) return;
    this.busy.set(g.uid);
    try { const {message} = await this.api.run(DELETE_SMS_CONFIGURATION, {uid: g.uid}); this.toast.successSnackbar(message); await this.load(); }
    catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }

  protected startTest(g: SmsGateway): void { this.testPhone = ''; this.testMessage = ''; this.testTried.set(false); this.testing.set(g); }
  protected async sendTest(): Promise<void> {
    this.testTried.set(true);
    const gateway = this.testing();
    if (!gateway || !this.testPhone.trim() || this.sending()) return;
    this.sending.set(true);
    try {
      const {message} = await this.api.run(TEST_SMS_CONFIGURATION, {uid: gateway.uid, phone: this.testPhone.trim(), message: this.testMessage.trim() || null});
      this.toast.successSnackbar(message); this.testing.set(null);
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.sending.set(false); }
  }
}
