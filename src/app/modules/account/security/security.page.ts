import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, ConfirmService, DataColumn, DataTableComponent, DialogComponent, InputComponent, ModalHeaderComponent, StatusChipComponent,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {ADMIN_STYLES} from '../../../shared/components/admin/admin.styles';
import {MfaSetupComponent} from '../../../layout/account/mfa-setup.component';
import {RecoveryCodesComponent} from '../../../layout/account/recovery-codes.component';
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
  template: `
    <section class="card" aria-labelledby="mfa-heading">
      <header>
        <div><h2 id="mfa-heading">Two-factor sign-in</h2><p>A code from your phone, asked for after your password.</p></div>
        <ea-status-chip [tone]="session()?.mfaEnabled ? 'green' : 'neutral'">{{ session()?.mfaEnabled ? 'On' : 'Off' }}</ea-status-chip>
      </header>
      @if (session()?.mfaEnabled) {
        @if (newCodes().length) {
          <pcw-recovery-codes [codes]="newCodes()"/>
        } @else {
          <p class="muted">{{ session()?.recoveryCodesRemaining ?? 0 }} recovery codes left.</p>
        }
        <div class="actions">
          <ea-button variant="secondary" size="md" icon="refresh" (pressed)="askOtp('regenerate')">New recovery codes</ea-button>
          <ea-button variant="ghost" size="md" (pressed)="askOtp('disable')">Turn off</ea-button>
        </div>
      } @else {
        <pcw-mfa-setup (finished)="mfaFinished()"/>
      }
    </section>

    <section class="card" aria-labelledby="sessions-heading">
      <header>
        <div><h2 id="sessions-heading">Where you're signed in</h2><p>Sign out anywhere you don't recognise.</p></div>
        <ea-button variant="secondary" size="md" icon="logout" [disabled]="otherSessions() === 0" [busy]="busy() === 'all'" (pressed)="revokeOthers()">
          Sign out other devices
        </ea-button>
      </header>
      <ea-data-table label="Sessions" [columns]="sessionColumns" [rows]="sessionRows()" [loading]="sessionsLoading()" [error]="sessionsError()"
                     emptyTitle="No active sessions" (retry)="loadSessions()" [rowActions]="sessionActions" (menuAction)="revoke($event.row)"/>
    </section>

    <section class="card" aria-labelledby="email-heading">
      <header><div><h2 id="email-heading">Sign-in email</h2><p>Currently <strong>{{ access.profile()?.email }}</strong>.</p></div></header>
      @if (session()?.pendingEmail || emailStep() === 'confirm') {
        <form class="toolbar" (ngSubmit)="confirmEmail()" novalidate>
          <ea-input class="grow" [label]="'Code sent to ' + (session()?.pendingEmail || newEmail())" name="emailOtp" autocomplete="one-time-code"
                    [disabled]="busy() === 'email'" [(ngModel)]="emailOtp" [error]="emailError()"/>
          <ea-button type="submit" size="md" [busy]="busy() === 'email'" [disabled]="!emailOtp().trim()">Confirm new email</ea-button>
        </form>
      } @else {
        <form class="toolbar" (ngSubmit)="requestEmail()" novalidate>
          <ea-input class="grow" label="New email" type="email" name="newEmail" autocomplete="email" [disabled]="busy() === 'email'"
                    [(ngModel)]="newEmail" [error]="emailError()"/>
          <ea-button type="submit" size="md" icon="mail" [busy]="busy() === 'email'" [disabled]="!newEmail().includes('@')">Send code</ea-button>
        </form>
      }
    </section>

    <section class="card" aria-labelledby="data-heading">
      <header>
        <div><h2 id="data-heading">Your data</h2><p>A copy of what Portico holds about you, as a JSON file.</p></div>
        <ea-button variant="secondary" size="md" icon="download" [busy]="busy() === 'export'" (pressed)="exportData()">Download my data</ea-button>
      </header>
    </section>

    <ea-dialog [open]="!!otpAction()" [width]="440" ariaLabel="Confirm with a two-factor code" (close)="otpAction.set(null)">
      <ea-modal-header [title]="otpAction() === 'disable' ? 'Turn off two-factor sign-in' : 'New recovery codes'"
                       sub="Enter the code from your authenticator app." (close)="otpAction.set(null)"/>
      <form class="dialog-body" (ngSubmit)="submitOtp()" novalidate>
        <ea-input label="Six-digit code" name="otp" autocomplete="one-time-code" [maxLength]="8" [disabled]="busy() === 'otp'"
                  [(ngModel)]="otp" [error]="otpError()"/>
        @if (otpAction() === 'regenerate') { <p class="muted small">Your current recovery codes stop working.</p> }
        <div class="actions">
          <ea-button variant="secondary" size="md" (pressed)="otpAction.set(null)">Cancel</ea-button>
          <ea-button type="submit" size="md" [busy]="busy() === 'otp'" [disabled]="otp().trim().length < 6">
            {{ otpAction() === 'disable' ? 'Turn off' : 'Create new codes' }}
          </ea-button>
        </div>
      </form>
    </ea-dialog>
  `,
  styles: [ADMIN_STYLES, `.dialog-body { display:grid; gap:16px; padding:0 24px 24px; }`],
})
export class SecurityPage {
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
