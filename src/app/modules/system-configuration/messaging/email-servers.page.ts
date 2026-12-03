import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, CheckboxComponent, ConfirmService, DialogComponent, EmptyDataComponent, InputComponent, ModalHeaderComponent, StatusChipComponent,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {ADMIN_STYLES} from '../../../shared/components/admin/admin.styles';
import {editor} from '../../../shared/components/admin/editor';
import {CONFIG_STYLES} from '../config.styles';
import {
  CREATE_EMAIL_CONFIGURATION, DELETE_EMAIL_CONFIGURATION, EMAIL_CONFIGURATIONS, TEST_EMAIL_CONFIGURATION, UPDATE_EMAIL_CONFIGURATION,
} from '../../../store/entities/system-configuration/messaging.graphql';

interface EmailServer {
  uid: string; name: string; host: string; port: number; username: string; useTls: boolean; useSsl: boolean; verifyTls: boolean;
  fromEmail: string; fromName: string; isDefault: boolean; hasPassword: boolean;
}
const blank = () => ({name: '', host: '', port: '587', username: '', password: '', security: 'tls' as 'tls' | 'ssl' | 'none',
  verifyTls: true, fromEmail: '', fromName: '', isDefault: false});
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** SMTP servers outgoing mail goes through. The default one is used unless a message names another. */
@Component({
  selector: 'pcw-email-servers-page',
  standalone: true,
  imports: [FormsModule, ButtonComponent, CheckboxComponent, DialogComponent, EmptyDataComponent, InputComponent, ModalHeaderComponent, StatusChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toolbar">
      <p class="intro grow">Mail goes out through the default server. With none saved, the server in the environment settings is used.</p>
      <ea-button size="md" icon="plus" (pressed)="edit.start()">Add server</ea-button>
    </div>
    @if (error()) { <p class="server-error" role="alert">{{ error() }}</p> }
    @else if (loading()) { <p class="muted">Loading…</p> }
    @else {
      @for (s of servers(); track s.uid) {
        <section class="card record">
          <div class="stack-sm">
            <div class="title"><strong>{{ s.name }}</strong>@if (s.isDefault) { <ea-status-chip tone="green">Default</ea-status-chip> }</div>
            <span class="mono">{{ s.host }}:{{ s.port }} · {{ s.useSsl ? 'SSL' : s.useTls ? 'TLS' : 'No encryption' }}</span>
            <span class="muted small">From {{ s.fromName ? s.fromName + ' <' + s.fromEmail + '>' : s.fromEmail }}@if (s.username) { · signs in as {{ s.username }} }</span>
          </div>
          <div class="actions">
            <ea-button variant="ghost" size="sm" icon="trash" [busy]="busy() === s.uid" (pressed)="remove(s)">Delete</ea-button>
            <ea-button variant="secondary" size="sm" icon="send" (pressed)="startTest(s)">Send a test</ea-button>
            <ea-button variant="secondary" size="sm" icon="edit" (pressed)="open(s)">Edit</ea-button>
          </div>
        </section>
      } @empty {
        <ea-empty-data title="No mail server saved" body="Mail uses the server set in the environment. Add one to manage it here."/>
      }
    }

    <ea-dialog [open]="edit.open()" [width]="600" [ariaLabel]="edit.uid() ? 'Edit mail server' : 'Add mail server'" (close)="edit.close()">
      <ea-modal-header [title]="edit.uid() ? 'Edit mail server' : 'Add mail server'" (close)="edit.close()"/>
      <form class="dialog-body" (ngSubmit)="save()" novalidate>
        <ea-input label="Name" name="name" [required]="true" [(ngModel)]="edit.form.name" [error]="need(edit.form.name, 'Enter a name.')"/>
        <div class="grid-3">
          <ea-input class="span-2" label="Host" name="host" placeholder="smtp.example.com" [required]="true" [(ngModel)]="edit.form.host" [error]="need(edit.form.host, 'Enter the host.')"/>
          <ea-input label="Port" name="port" type="number" [min]="1" [max]="65535" [required]="true" [(ngModel)]="edit.form.port" [error]="portError()"/>
        </div>
        <fieldset class="choice"><legend>Encryption</legend>
          @for (option of securityOptions; track option.value) {
            <label><input type="radio" name="security" [value]="option.value" [(ngModel)]="edit.form.security"/> {{ option.label }}</label>
          }
        </fieldset>
        @if (edit.form.security !== 'none') { <ea-checkbox name="verifyTls" label="Check the server's certificate" sub="Turn off only for a server with a self-signed certificate." [(ngModel)]="edit.form.verifyTls"/> }
        <div class="grid-2">
          <ea-input label="Username" name="username" autocomplete="off" [(ngModel)]="edit.form.username"/>
          <ea-input label="Password" name="password" type="password" autocomplete="new-password" [(ngModel)]="edit.form.password"
            [hint]="hasPassword() ? 'Saved. Leave blank to keep it.' : null"/>
        </div>
        <div class="grid-2">
          <ea-input label="From address" name="fromEmail" type="email" [required]="true" [(ngModel)]="edit.form.fromEmail" [error]="fromError()"/>
          <ea-input label="From name" name="fromName" placeholder="Portico" [(ngModel)]="edit.form.fromName"/>
        </div>
        <ea-checkbox name="isDefault" label="Use for all outgoing mail" [(ngModel)]="edit.form.isDefault"/>
        @if (edit.error()) { <p class="server-error" role="alert">{{ edit.error() }}</p> }
        <div class="actions">
          <ea-button variant="secondary" size="md" (pressed)="edit.close()">Cancel</ea-button>
          <ea-button type="submit" size="md" [busy]="edit.saving()">Save</ea-button>
        </div>
      </form>
    </ea-dialog>

    <ea-dialog [open]="!!testing()" [width]="440" ariaLabel="Send a test email" (close)="testing.set(null)">
      <ea-modal-header title="Send a test email" [sub]="testing()?.name ?? null" (close)="testing.set(null)"/>
      <form class="dialog-body" (ngSubmit)="sendTest()" novalidate>
        <ea-input label="Send to" name="to" type="email" [required]="true" [(ngModel)]="testTo" [error]="testTried() && !validEmail(testTo) ? 'Enter an email address.' : null"/>
        <div class="actions">
          <ea-button variant="secondary" size="md" (pressed)="testing.set(null)">Cancel</ea-button>
          <ea-button type="submit" size="md" icon="send" [busy]="sending()">Send</ea-button>
        </div>
      </form>
    </ea-dialog>
  `,
  styles: [ADMIN_STYLES, CONFIG_STYLES],
})
export class EmailServersPage {
  private readonly api = inject(ApiService);
  private readonly access = inject(AccessService);
  private readonly toast = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);

  protected readonly servers = signal<EmailServer[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal<string | null>(null);
  protected readonly edit = editor(blank);
  protected readonly securityOptions = [{value: 'tls', label: 'TLS (port 587)'}, {value: 'ssl', label: 'SSL (port 465)'}, {value: 'none', label: 'None'}];
  protected readonly testing = signal<EmailServer | null>(null);
  protected testTo = ''; protected readonly testTried = signal(false); protected readonly sending = signal(false);

  constructor() { void this.load(); }

  private async load(): Promise<void> {
    try { this.servers.set(await this.api.list<EmailServer>(EMAIL_CONFIGURATIONS)); this.error.set(null); }
    catch (e) { this.error.set(errorMessage(e)); } finally { this.loading.set(false); }
  }

  protected validEmail(value: string): boolean { return EMAIL.test(value.trim()); }
  protected need(value: string, message: string): string | null { return this.edit.tried() && !value.trim() ? message : null; }
  protected portError(): string | null {
    const port = Number(this.edit.form.port);
    return this.edit.tried() && !(Number.isInteger(port) && port > 0 && port < 65536) ? 'Enter a port between 1 and 65535.' : null;
  }
  protected fromError(): string | null { return this.edit.tried() && !this.validEmail(this.edit.form.fromEmail) ? 'Enter an email address.' : null; }
  protected hasPassword(): boolean { return !!this.servers().find(s => s.uid === this.edit.uid())?.hasPassword; }

  protected open(s: EmailServer): void {
    this.edit.start(s.uid, {name: s.name, host: s.host, port: String(s.port), username: s.username, security: s.useSsl ? 'ssl' : s.useTls ? 'tls' : 'none',
      verifyTls: s.verifyTls, fromEmail: s.fromEmail, fromName: s.fromName, isDefault: s.isDefault});
  }

  protected async save(): Promise<void> {
    const f = this.edit.form;
    const valid = !!f.name.trim() && !!f.host.trim() && !this.portError() && this.validEmail(f.fromEmail);
    const uid = this.edit.uid();
    const saved = await this.edit.submit(valid, () => this.api.run(uid ? UPDATE_EMAIL_CONFIGURATION : CREATE_EMAIL_CONFIGURATION, {input: {
      ...(uid ? {uid} : {}), name: f.name.trim(), host: f.host.trim(), port: Number(f.port), username: f.username.trim(),
      ...(f.password ? {password: f.password} : {}), useTls: f.security === 'tls', useSsl: f.security === 'ssl', verifyTls: f.verifyTls,
      fromEmail: f.fromEmail.trim(), fromName: f.fromName.trim(), isDefault: f.isDefault,
    }}));
    if (saved) { this.toast.successSnackbar('Mail server saved.'); await this.load(); }
  }

  protected async remove(s: EmailServer): Promise<void> {
    if (!await this.confirm.ask({title: `Delete ${s.name}?`, tone: 'rose', confirmLabel: 'Delete',
      message: s.isDefault ? 'This is the default server. Mail falls back to the environment settings until you choose another.' : undefined})) return;
    this.busy.set(s.uid);
    try { const {message} = await this.api.run(DELETE_EMAIL_CONFIGURATION, {uid: s.uid}); this.toast.successSnackbar(message); await this.load(); }
    catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }

  protected startTest(s: EmailServer): void { this.testTo = this.access.profile()?.email ?? ''; this.testTried.set(false); this.testing.set(s); }
  protected async sendTest(): Promise<void> {
    this.testTried.set(true);
    const server = this.testing();
    if (!server || !this.validEmail(this.testTo) || this.sending()) return;
    this.sending.set(true);
    try {
      const {message} = await this.api.run(TEST_EMAIL_CONFIGURATION, {uid: server.uid, email: this.testTo.trim()});
      this.toast.successSnackbar(message); this.testing.set(null);
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.sending.set(false); }
  }
}
