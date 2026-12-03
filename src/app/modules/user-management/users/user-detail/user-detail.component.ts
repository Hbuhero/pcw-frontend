import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {DocumentNode} from 'graphql';
import {
  ButtonComponent, ChipGroupComponent, ChoiceOption, ConfirmService, DataColumn, DataTableComponent, DrawerComponent, InputComponent,
  SelectComponent, SelectOption, StatusChipComponent, TabOption, TabsComponent,
} from '../../../../shared/ui';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {AccessService} from '../../../../services/access.service';
import {NotificationService} from '../../../../services/notification.service';
import {pagedList} from '../../../../shared/components/admin/paged-list';
import {RecordHistoryComponent} from '../../../../shared/components/admin/record-history/record-history.component';
import {dateOnly, dateTime, enumLabel} from '../../../../shared/helpers/format';
import {
  ACTIVATE_USER, ASSIGN_ROLES_TO_USER, CANCEL_USER_INVITATION, DEACTIVATE_USER, DELETE_USER, REQUIRE_USER_PASSWORD_CHANGE, RESEND_USER_INVITATION,
  RESET_USER_MFA, RESTORE_USER, REVOKE_USER_SESSIONS, SEND_USER_PASSWORD_RESET, SET_USER_ACCOUNT_STATUS, UPDATE_USER, USER_CONSENTS, USER_DETAIL, USER_LOGINS,
} from '../../../../store/entities/user-management/users.graphql';
import {ROLE_CHOICES} from '../../../../store/entities/user-management/roles.graphql';
import {AccountStatus, RoleChoice, UserDetail, userName, userStatus} from '../../user.model';

interface UserAction {
  key: string; label: string; group: 'access' | 'security'; permission: string; when: (user: UserDetail) => boolean;
  run: (user: UserDetail) => {document: DocumentNode; variables: Record<string, unknown>};
  confirm?: {title: string; message: string; label: string};
}

const byUid = (document: DocumentNode) => (user: UserDetail) => ({document, variables: {uid: user.uid}});
const status = (value: AccountStatus) => (user: UserDetail) => ({document: SET_USER_ACCOUNT_STATUS, variables: {uid: user.uid, status: value}});

/** Every one-click action on an account, with who may use it and when it applies. */
const ACTIONS: UserAction[] = [
  {key: 'resend', label: 'Resend invitation', group: 'access', permission: 'can_create_user', when: u => !!u.invitationPending && !u.deleted, run: byUid(RESEND_USER_INVITATION)},
  {key: 'cancel', label: 'Cancel invitation', group: 'access', permission: 'can_delete_user', when: u => !!u.invitationPending && !u.deleted, run: byUid(CANCEL_USER_INVITATION),
    confirm: {title: 'Cancel this invitation?', message: 'The link in their email stops working and the account is removed.', label: 'Cancel invitation'}},
  {key: 'activate', label: 'Activate', group: 'access', permission: 'can_edit_user', when: u => !u.isActive && !u.deleted && !u.invitationPending, run: byUid(ACTIVATE_USER)},
  {key: 'deactivate', label: 'Deactivate', group: 'access', permission: 'can_edit_user', when: u => u.isActive && !u.deleted, run: byUid(DEACTIVATE_USER),
    confirm: {title: 'Deactivate this account?', message: 'They are signed out everywhere and cannot sign in until reactivated.', label: 'Deactivate'}},
  {key: 'suspend', label: 'Suspend', group: 'access', permission: 'can_edit_user', when: u => u.accountStatus === 'ACTIVE' && !u.deleted, run: status('SUSPENDED'),
    confirm: {title: 'Suspend this account?', message: 'A temporary lock: they are signed out and cannot sign in until you lift it.', label: 'Suspend'}},
  {key: 'block', label: 'Block', group: 'access', permission: 'can_edit_user', when: u => u.accountStatus !== 'BLOCKED' && !u.deleted, run: status('BLOCKED'),
    confirm: {title: 'Block this account?', message: 'For a compromised or abusive account: they are signed out and cannot sign in.', label: 'Block'}},
  {key: 'unlock', label: 'Lift suspension or block', group: 'access', permission: 'can_edit_user', when: u => u.accountStatus !== 'ACTIVE' && !!u.accountStatus && !u.deleted, run: status('ACTIVE')},
  {key: 'delete', label: 'Delete', group: 'access', permission: 'can_delete_user', when: u => !u.deleted, run: byUid(DELETE_USER),
    confirm: {title: 'Delete this account?', message: 'The account is hidden and cannot sign in. Its history is kept and it can be restored.', label: 'Delete'}},
  {key: 'restore', label: 'Restore', group: 'access', permission: 'can_delete_user', when: u => u.deleted, run: byUid(RESTORE_USER)},
  {key: 'reset', label: 'Email a password reset link', group: 'security', permission: 'can_reset_user_password', when: u => !u.deleted && !u.invitationPending, run: byUid(SEND_USER_PASSWORD_RESET)},
  {key: 'force', label: 'Require a new password at next sign-in', group: 'security', permission: 'can_reset_user_password', when: u => !u.deleted && !u.mustChangePassword && !!u.hasPassword,
    run: byUid(REQUIRE_USER_PASSWORD_CHANGE)},
  {key: 'mfa', label: 'Reset two-factor sign-in', group: 'security', permission: 'can_reset_user_mfa', when: u => u.mfaEnabled && !u.deleted, run: byUid(RESET_USER_MFA),
    confirm: {title: 'Reset two-factor sign-in?', message: 'For a lost phone: their authenticator and recovery codes stop working and they set it up again.', label: 'Reset'}},
  {key: 'sessions', label: 'Sign out everywhere', group: 'security', permission: 'can_revoke_user_sessions', when: u => !u.deleted, run: byUid(REVOKE_USER_SESSIONS),
    confirm: {title: 'Sign this person out everywhere?', message: 'Every browser and device they use will need to sign in again.', label: 'Sign out'}},
];

@Component({
  selector: 'pcw-user-detail-page',
  standalone: true,
  imports: [FormsModule, RouterLink, ButtonComponent, ChipGroupComponent, DataTableComponent, DrawerComponent, InputComponent, SelectComponent,
    StatusChipComponent, TabsComponent, RecordHistoryComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './user-detail.component.html',
  styleUrl: './user-detail.component.scss',
})
export class UserDetailComponent {
  protected readonly access = inject(AccessService);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);
  private readonly uid = inject(ActivatedRoute).snapshot.paramMap.get('uid') ?? '';
  protected readonly dateTime = dateTime; protected readonly dateOnly = dateOnly; protected readonly enumLabel = enumLabel;

  protected readonly user = signal<UserDetail | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal<string | null>(null);
  protected readonly name = computed(() => { const u = this.user(); return u ? userName(u) : ''; });
  protected readonly badge = computed(() => { const u = this.user(); return u ? userStatus(u) : {label: '', tone: 'neutral'}; });

  protected readonly groups = [{key: 'access' as const, label: 'Access'}, {key: 'security' as const, label: 'Security'}];
  protected actions(group: 'access' | 'security'): UserAction[] {
    const user = this.user();
    return user ? ACTIONS.filter(a => a.group === group && this.access.can(a.permission) && a.when(user)) : [];
  }

  protected readonly roleNames = computed(() => (this.user()?.roles ?? []).map(r => r.name).join(', '));
  protected readonly roles = signal<RoleChoice[]>([]);
  protected readonly roleUids = signal<string[]>([]);
  protected readonly roleChips = computed<ChoiceOption<string>[]>(() => this.roles().map(r => ({value: r.uid, label: r.name, note: r.description})));
  protected readonly rolesChanged = computed(() => {
    const saved = (this.user()?.roles ?? []).map(r => r.uid).sort().join(), current = [...this.roleUids()].sort().join();
    return saved !== current;
  });

  protected readonly tab = signal<'logins' | 'consents' | 'history'>('logins');
  protected readonly tabs = computed<TabOption[]>(() => [
    {key: 'logins', label: 'Sign-ins', disabled: !this.access.can('can_view_login_history')},
    {key: 'consents', label: 'Consents'}, {key: 'history', label: 'Change history', disabled: !this.access.can('can_view_audit_logs')},
  ]);
  protected readonly logins = pagedList(request => this.access.can('can_view_login_history')
    ? this.api.page<{id: string; loggedInAt: string; ipAddress: string; browser: string; os: string; label: string; isNewDevice: boolean}>(
      USER_LOGINS, request, {filtering: {userUid: this.uid}})
    : Promise.resolve({items: [], total: 0, page: 1, pages: 1}), {size: 10});
  protected readonly loginColumns: DataColumn[] = [{key: 'when', label: 'When'}, {key: 'device', label: 'Device'}, {key: 'ip', label: 'IP address'}];
  protected readonly loginRows = computed(() => this.logins.rows().map(r => ({
    uid: r.id, when: dateTime(r.loggedInAt), device: r.label || [r.browser, r.os].filter(Boolean).join(' on ') || '—', ip: r.ipAddress || '—',
  })));
  protected readonly consents = signal<Array<{uid: string; document: string; version: string; acceptedAt: string; ipAddress: string}>>([]);
  protected readonly consentColumns: DataColumn[] = [{key: 'document', label: 'Document'}, {key: 'version', label: 'Version'}, {key: 'when', label: 'Accepted'}, {key: 'ip', label: 'IP address'}];
  protected readonly consentRows = computed(() => this.consents().map(c => ({uid: c.uid, document: enumLabel(c.document), version: c.version, when: dateTime(c.acceptedAt), ip: c.ipAddress || '—'})));

  protected readonly genders: SelectOption<string | null>[] = [{value: 'MALE', label: 'Male'}, {value: 'FEMALE', label: 'Female'}];
  protected readonly editOpen = signal(false); protected readonly editError = signal<string | null>(null);
  protected edit = {firstName: '', middleName: '', lastName: '', phone: '', gender: null as string | null, dateOfBirth: ''};

  constructor() {
    void this.load();
    void this.loadRoles();
    this.api.list<{uid: string; document: string; version: string; acceptedAt: string; ipAddress: string}>(USER_CONSENTS, {userUid: this.uid})
      .then(list => this.consents.set(list), () => undefined);
  }

  private async load(): Promise<void> {
    try {
      const user = await this.api.one<UserDetail>(USER_DETAIL, {uid: this.uid});
      this.user.set(user); this.roleUids.set((user.roles ?? []).map(r => r.uid));
    } catch (e) { this.error.set(errorMessage(e)); }
  }

  private async loadRoles(): Promise<void> {
    if (!this.access.can('can_view_roles')) return;
    try { this.roles.set((await this.api.page<RoleChoice>(ROLE_CHOICES, {size: 200, sortBy: 'name', sortDirection: 'ASC'}, {filtering: {active: true}})).items); }
    catch { /* Roles stay read-only. */ }
  }

  protected async run(action: UserAction): Promise<void> {
    const user = this.user(); if (!user || this.busy()) return;
    if (action.confirm && !await this.confirm.ask({title: action.confirm.title, message: action.confirm.message, confirmLabel: action.confirm.label})) return;
    this.busy.set(action.key);
    try {
      const {document, variables} = action.run(user);
      const {message} = await this.api.run(document, variables);
      this.toast.successSnackbar(message); await this.load();
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }

  protected async saveRoles(): Promise<void> {
    this.busy.set('roles');
    try {
      const {message} = await this.api.run(ASSIGN_ROLES_TO_USER, {input: {userUid: this.uid, roleUids: this.roleUids()}});
      this.toast.successSnackbar(message); await this.load();
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }

  protected openEdit(): void {
    const u = this.user(); if (!u) return;
    this.edit = {firstName: u.firstName, middleName: u.middleName, lastName: u.lastName, phone: u.phone, gender: u.gender, dateOfBirth: u.dateOfBirth ?? ''};
    this.editError.set(null); this.editOpen.set(true);
  }

  protected async saveEdit(): Promise<void> {
    if (this.busy()) return;
    if (!this.edit.firstName.trim() || !this.edit.lastName.trim()) { this.editError.set('First and last name are required.'); return; }
    this.busy.set('edit'); this.editError.set(null);
    try {
      const e = this.edit;
      const {message} = await this.api.run(UPDATE_USER, {input: {uid: this.uid, firstName: e.firstName.trim(), middleName: e.middleName.trim(),
        lastName: e.lastName.trim(), phone: e.phone.trim(), gender: e.gender, dateOfBirth: e.dateOfBirth || null}});
      this.toast.successSnackbar(message); this.editOpen.set(false); await this.load();
    } catch (err) { this.editError.set(errorMessage(err)); } finally { this.busy.set(null); }
  }
}
