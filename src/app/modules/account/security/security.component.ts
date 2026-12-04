import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {MatButton} from '@angular/material/button';
import {MatIcon} from '@angular/material/icon';
import {DataTableComponent} from '../../../shared/components/data-table/data-table.component';
import {DataColumn} from '../../../shared/components/data-table/data-table.model';
import {StatusChipComponent} from '../../../shared/components/status-chip/status-chip.component';
import {DialogService} from '../../../services/dialog.service';
import {ChangeEmailComponent} from '../my-profile/change-email/change-email.component';
import {MfaCodeAction, MfaCodeDialogComponent, MfaCodeResult} from './mfa-code-dialog/mfa-code-dialog.component';
import {GraphqlService} from '../../../services/graphql.service';
import {firstResult} from '../../../store/base.entity';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {MfaSetupComponent} from '../components/mfa-setup/mfa-setup.component';
import {RecoveryCodesComponent} from '../components/recovery-codes/recovery-codes.component';
import {dateTime, saveBlob} from '../../../shared/helpers/format';
import {EXPORT_MY_DATA, MY_SESSIONS, REVOKE_ALL_MY_SESSIONS, REVOKE_MY_SESSION} from '../../../store/entities/account/account.graphql';

interface Session {
  id: string; created: string; expires: string; ipAddress: string; browser: string; os: string; device: string;
  provider: string; label: string; isCurrent: boolean;
}
@Component({
  selector: 'pcw-security-page',
  standalone: true,
  imports: [MatButton, MatIcon, DataTableComponent, StatusChipComponent, MfaSetupComponent, RecoveryCodesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './security.component.html',
  styleUrl: './security.component.scss',
})
export class SecurityComponent {
  protected readonly access = inject(AccessService);
  private readonly graphqlService = inject(GraphqlService);
  private readonly toast = inject(NotificationService);
  private readonly dialog = inject(DialogService);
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

  protected readonly busy = signal<'all' | 'export' | null>(null);
  protected readonly newCodes = signal<string[]>([]);

  constructor() { void this.access.ensureLoaded(); void this.loadSessions(); }

  protected async loadSessions(): Promise<void> {
    this.sessionsLoading.set(true); this.sessionsError.set(null);
    try {
      const result = firstResult<Session[]>((await this.graphqlService.query({query: MY_SESSIONS}))?.data);
      if (result?.status) this.sessions.set(result.dataList ?? []); else this.sessionsError.set(result?.message ?? 'Sessions could not be loaded.');
    } finally { this.sessionsLoading.set(false); }
  }

  protected async revoke(row: {session: Session}): Promise<void> {
    if (await this.mutate(REVOKE_MY_SESSION, {sessionId: row.session.id})) await this.loadSessions();
  }

  protected async revokeOthers(): Promise<void> {
    if (!await this.dialog.confirmation({title: 'Sign out other devices?', message: 'Every other browser and device will need to sign in again.', confirmLabel: 'Sign out others'})) return;
    this.busy.set('all');
    try {
      if (await this.mutate(REVOKE_ALL_MY_SESSIONS, {includeCurrent: false})) await this.loadSessions();
    } finally { this.busy.set(null); }
  }

  protected async mfaFinished(): Promise<void> { await this.access.refresh(); this.toast.successSnackbar('Two-factor sign-in is on.'); }

  protected changeEmail(): void { this.dialog.openModal({component: ChangeEmailComponent, width: '460px'}); }

  /** Turning MFA off or replacing the recovery codes both need a fresh code from the app. */
  protected async confirmWithCode(action: MfaCodeAction): Promise<void> {
    this.newCodes.set([]);
    const result = await this.dialog.open<MfaCodeResult, MfaCodeAction>({component: MfaCodeDialogComponent, data: action, width: '440px'});
    if (result === undefined) return;
    if (Array.isArray(result)) this.newCodes.set(result);
    await this.access.refresh();
  }

  protected async exportData(): Promise<void> {
    this.busy.set('export');
    try {
      const result = firstResult<{data: string}>((await this.graphqlService.query({query: EXPORT_MY_DATA}))?.data);
      if (!result?.status || !result.data) { this.toast.errorMessage(result?.message ?? 'Your data could not be exported.'); return; }
      const exported = result.data.data;
      const pretty = JSON.stringify(typeof exported === 'string' ? JSON.parse(exported) : exported, null, 2);
      saveBlob(new Blob([pretty], {type: 'application/json'}), 'portico-my-data.json');
    } finally { this.busy.set(null); }
  }

  /** NCC's call shape: the message on success, the backend's message on failure; true when it worked. */
  private async mutate(mutation: unknown, variables: Record<string, unknown>): Promise<boolean> {
    const result = firstResult((await this.graphqlService.mutate({mutation, variables}))?.data);
    if (result?.status) this.toast.successMessage(result.message ?? '', undefined, undefined, false);
    else this.toast.errorMessage(result?.message ?? 'That could not be done.');
    return !!result?.status;
  }
}
