import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, CheckboxComponent, ConfirmService, DialogComponent, EmptyDataComponent, InputComponent, ModalHeaderComponent, SelectComponent,
  SelectOption, StatusChipComponent, TextareaComponent,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {NotificationService} from '../../../services/notification.service';
import {ADMIN_STYLES} from '../../../shared/components/admin/admin.styles';
import {editor} from '../../../shared/components/admin/editor';
import {CONFIG_STYLES} from '../config.styles';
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
  template: `
    <div class="toolbar">
      <p class="intro grow">Text messages go out through the default gateway. Any setting left blank here is taken from the environment.</p>
      <ea-button size="md" icon="plus" (pressed)="create()">Add gateway</ea-button>
    </div>
    @if (error()) { <p class="server-error" role="alert">{{ error() }}</p> }
    @else if (loading()) { <p class="muted">Loading…</p> }
    @else {
      @for (g of gateways(); track g.uid) {
        <section class="card record">
          <div class="stack-sm">
            <div class="title">
              <strong>{{ g.name }}</strong>
              @if (g.isDefault) { <ea-status-chip tone="green">Default</ea-status-chip> }
              <ea-status-chip [tone]="g.isReady ? 'green' : 'amber'">{{ g.isReady ? 'Ready' : 'Not ready' }}</ea-status-chip>
            </div>
            <span class="muted small">{{ providerName(g.provider) }}@if (g.senderId) { · sends as {{ g.senderId }} }</span>
            @if (g.missingSettings.length) { <span class="small warn">Missing: {{ g.missingSettings.join(', ') }}</span> }
            @if (g.envFallbacks.length) { <span class="muted small">From the environment: {{ g.envFallbacks.join(', ') }}</span> }
          </div>
          <div class="actions">
            <ea-button variant="ghost" size="sm" icon="trash" [busy]="busy() === g.uid" (pressed)="remove(g)">Delete</ea-button>
            <ea-button variant="secondary" size="sm" icon="send" (pressed)="startTest(g)">Send a test</ea-button>
            <ea-button variant="secondary" size="sm" icon="edit" (pressed)="open(g)">Edit</ea-button>
          </div>
        </section>
      } @empty {
        <ea-empty-data title="No SMS gateway saved" body="Text messages use the gateway set in the environment, if any."/>
      }
    }

    <ea-dialog [open]="edit.open()" [width]="600" [ariaLabel]="edit.uid() ? 'Edit SMS gateway' : 'Add SMS gateway'" (close)="edit.close()">
      <ea-modal-header [title]="edit.uid() ? 'Edit SMS gateway' : 'Add SMS gateway'" (close)="edit.close()"/>
      <form class="dialog-body" (ngSubmit)="save()" novalidate>
        <div class="grid-2">
          <ea-input label="Name" name="name" [required]="true" [(ngModel)]="edit.form.name" [error]="edit.tried() && !edit.form.name.trim() ? 'Enter a name.' : null"/>
          <ea-select label="Provider" name="provider" [required]="true" [options]="providerOptions()" [(ngModel)]="edit.form.provider"
            [error]="edit.tried() && !edit.form.provider ? 'Choose a provider.' : null"/>
        </div>
        @for (f of fields; track f.key) {
          <ea-input [label]="f.label" [name]="f.field" [type]="f.type" autocomplete="off" [(ngModel)]="$any(edit.form)[f.field]" [hint]="hint(f.key)"/>
        }
        <ea-input label="Username" name="username" autocomplete="off" [(ngModel)]="edit.form.username"/>
        <ea-checkbox name="isDefault" label="Use for all text messages" [(ngModel)]="edit.form.isDefault"/>
        @if (edit.error()) { <p class="server-error" role="alert">{{ edit.error() }}</p> }
        <div class="actions">
          <ea-button variant="secondary" size="md" (pressed)="edit.close()">Cancel</ea-button>
          <ea-button type="submit" size="md" [busy]="edit.saving()">Save</ea-button>
        </div>
      </form>
    </ea-dialog>

    <ea-dialog [open]="!!testing()" [width]="440" ariaLabel="Send a test text" (close)="testing.set(null)">
      <ea-modal-header title="Send a test text" [sub]="testing()?.name ?? null" (close)="testing.set(null)"/>
      <form class="dialog-body" (ngSubmit)="sendTest()" novalidate>
        <ea-input label="Phone number" name="phone" type="tel" placeholder="2557XXXXXXXX" [required]="true" [(ngModel)]="testPhone"
          [error]="testTried() && !testPhone.trim() ? 'Enter a phone number.' : null"/>
        <ea-textarea label="Message" name="message" [rows]="3" hint="Leave blank for the standard test message." [(ngModel)]="testMessage"/>
        <div class="actions">
          <ea-button variant="secondary" size="md" (pressed)="testing.set(null)">Cancel</ea-button>
          <ea-button type="submit" size="md" icon="send" [busy]="sending()">Send</ea-button>
        </div>
      </form>
    </ea-dialog>
  `,
  styles: [ADMIN_STYLES, CONFIG_STYLES, `.warn { color:var(--color-danger); }`],
})
export class SmsGatewaysPage {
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
