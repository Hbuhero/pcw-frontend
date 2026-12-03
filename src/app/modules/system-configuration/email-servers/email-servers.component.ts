import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, CheckboxComponent, ConfirmService, DialogComponent, EmptyDataComponent, InputComponent, ModalHeaderComponent, StatusChipComponent,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {editor} from '../../../shared/components/admin/editor';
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
  templateUrl: './email-servers.component.html',
  styleUrl: './email-servers.component.scss',
})
export class EmailServersComponent {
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
