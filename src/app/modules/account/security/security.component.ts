import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, ConfirmService, DataColumn, DataTableComponent, DialogComponent, InputComponent, ModalHeaderComponent, StatusChipComponent,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {MfaSetupComponent} from '../../../layout/account/mfa-setup/mfa-setup.component';
import {RecoveryCodesComponent} from '../../../layout/account/recovery-codes/recovery-codes.component';
import {dateTime, saveBlob} from '../../../shared/helpers/format';
import {
  CONFIRM_EMAIL_CHANGE, DISABLE_MFA, EXPORT_MY_DATA, MY_SESSIONS, REGENERATE_MFA_RECOVERY_CODES, REQUEST_EMAIL_CHANGE,
  REVOKE_ALL_MY_SESSIONS, REVOKE_MY_SESSION,
} from '../../../store/entities/account/account.graphql';

interface Session {
  id: string; created: string; expires: string; ipAddress: string; browser: string; os: string; device: string;
  provider: string; label: string; isCurrent: boolean;
}
type OtpAction = 'disable' | 'regenerate';

@Component({
  selector: 'pcw-security-page',
  standalone: true,
  imports: [FormsModule, ButtonComponent, DataTableComponent, DialogComponent, InputComponent, ModalHeaderComponent, StatusChipComponent,
    MfaSetupComponent, RecoveryCodesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './security.component.html',
  styleUrl: './security.component.scss',
})
export class SecurityComponent {
  protected readonly access = inject(AccessService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);
  protected readonly session = this.access.session;

  protected readonly sessions = signal<Session[]>([]);
  protected readonly sessionsLoading = signal(false); protected readonly sessionsError = signal<string | null>(null);
  protected readonly otherSessions = computed(() => this.sessions().filter(s => !s.isCurrent).length);
  protected readonly sessionColumns: DataColumn[] = [
    {key: 'device', label: 'Device'}, {key: 'where', label: 'IP address'}, {key: 'created', label: 'Signed in'},
    {key: 'expires', label: 'Expires'}, {key: 'state', label: '', type: 'chip'},
  ];
  protected readonly sessionRows = computed(() => this.sessions().map(s => ({
    uid: s.id, session: s,
    device: {text: s.label || [s.browser, s.os].filter(Boolean).join(' on ') || 'Unknown device', sub: s.provider || undefined},
    where: s.ipAddress || '—', created: dateTime(s.created), expires: dateTime(s.expires),
    state: s.isCurrent ? {label: 'This device', tone: 'accent'} : null,
  })));
  protected readonly sessionActions = (row: {session: Session}) =>
    row.session.isCurrent ? [] : [{key: 'revoke', label: 'Sign out'}];

  protected readonly busy = signal<'all' | 'email' | 'export' | 'otp' | null>(null);
  protected readonly newEmail = signal(''); protected readonly emailOtp = signal('');
  protected readonly emailStep = signal<'request' | 'confirm'>('request'); protected readonly emailError = signal<string | null>(null);
  protected readonly otpAction = signal<OtpAction | null>(null); protected readonly otp = signal('');
  protected readonly otpError = signal<string | null>(null); protected readonly newCodes = signal<string[]>([]);

  constructor() { void this.access.ensureLoaded(); void this.loadSessions(); }

  protected async loadSessions(): Promise<void> {
    this.sessionsLoading.set(true); this.sessionsError.set(null);
    try { this.sessions.set(await this.api.list<Session>(MY_SESSIONS)); }
    catch (e) { this.sessionsError.set(errorMessage(e)); } finally { this.sessionsLoading.set(false); }
  }

  protected async revoke(row: {session: Session}): Promise<void> {
    try {
      const {message} = await this.api.run(REVOKE_MY_SESSION, {sessionId: row.session.id});
      this.toast.successSnackbar(message); await this.loadSessions();
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); }
  }

  protected async revokeOthers(): Promise<void> {
    if (!await this.confirm.ask({title: 'Sign out other devices?', message: 'Every other browser and device will need to sign in again.', confirmLabel: 'Sign out others'})) return;
    this.busy.set('all');
    try {
      const {message} = await this.api.run(REVOKE_ALL_MY_SESSIONS, {includeCurrent: false});
      this.toast.successSnackbar(message); await this.loadSessions();
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }

  protected async mfaFinished(): Promise<void> { await this.access.refresh(); this.toast.successSnackbar('Two-factor sign-in is on.'); }

  protected askOtp(action: OtpAction): void { this.otp.set(''); this.otpError.set(null); this.newCodes.set([]); this.otpAction.set(action); }

  protected async submitOtp(): Promise<void> {
    const action = this.otpAction(); if (!action || this.busy()) return;
    this.busy.set('otp'); this.otpError.set(null);
    try {
      if (action === 'disable') {
        const {message} = await this.api.run(DISABLE_MFA, {otp: this.otp().trim()});
        this.toast.successSnackbar(message);
      } else {
        const result = await this.api.save<{recoveryCodes: string[]}>(REGENERATE_MFA_RECOVERY_CODES, {otp: this.otp().trim()});
        this.newCodes.set(result.recoveryCodes ?? []);
      }
      this.otpAction.set(null); await this.access.refresh();
    } catch (e) { this.otpError.set(errorMessage(e)); } finally { this.busy.set(null); }
  }

  protected async requestEmail(): Promise<void> {
    if (this.busy()) return;
    this.busy.set('email'); this.emailError.set(null);
    try {
      const {message} = await this.api.run(REQUEST_EMAIL_CHANGE, {newEmail: this.newEmail().trim()});
      this.toast.successSnackbar(message); this.emailStep.set('confirm'); this.emailOtp.set('');
    } catch (e) { this.emailError.set(errorMessage(e)); } finally { this.busy.set(null); }
  }

  protected async confirmEmail(): Promise<void> {
    if (this.busy()) return;
    this.busy.set('email'); this.emailError.set(null);
    try {
      const {message} = await this.api.run(CONFIRM_EMAIL_CHANGE, {otp: this.emailOtp().trim()});
      this.toast.successSnackbar(message); this.emailStep.set('request'); this.newEmail.set('');
      await this.access.refresh();
    } catch (e) { this.emailError.set(errorMessage(e)); } finally { this.busy.set(null); }
  }

  protected async exportData(): Promise<void> {
    this.busy.set('export');
    try {
      const result = await this.api.one<{data: string}>(EXPORT_MY_DATA);
      const pretty = JSON.stringify(typeof result.data === 'string' ? JSON.parse(result.data) : result.data, null, 2);
      saveBlob(new Blob([pretty], {type: 'application/json'}), 'portico-my-data.json');
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }
}
