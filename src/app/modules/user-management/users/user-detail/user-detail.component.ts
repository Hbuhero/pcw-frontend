import {Component, computed, effect, inject, OnInit, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {ActivatedRoute} from '@angular/router';
import {Store} from '@ngrx/store';
import {DocumentNode} from 'graphql';
import {SharedModule} from '../../../../shared/shared.module';
import {DataColumn} from '../../../../shared/components/data-table/data-table.model';
import {RecordHistoryComponent} from '../../../../shared/components/admin/record-history/record-history.component';
import {initializedPageableParameter} from '../../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType} from '../../../../shared/interfaces/table.interface';
import {dateOnly, dateTime, enumLabel} from '../../../../shared/helpers/format';
import {AuthService} from '../../../../services/auth.service';
import {GraphqlService} from '../../../../services/graphql.service';
import {NotificationService} from '../../../../services/notification.service';
import {SettingsService} from '../../../../services/settings.service';
import {AppState} from '../../../../store';
import {firstResult} from '../../../../store/base.entity';
import {StoreItemActions} from '../../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../../store/entities/store-item/store-item.model';
import {selectFilterStoreItem} from '../../../../store/entities/store-item/store-item.selectors';
import {
  ACTIVATE_USER, ASSIGN_ROLES_TO_USER, CANCEL_USER_INVITATION, DEACTIVATE_USER, DELETE_USER, REQUIRE_USER_PASSWORD_CHANGE, RESEND_USER_INVITATION,
  RESET_USER_MFA, RESTORE_USER, REVOKE_USER_SESSIONS, SEND_USER_PASSWORD_RESET, SET_USER_ACCOUNT_STATUS, USER_CONSENTS, USER_DETAIL, USER_LOGINS,
} from '../../../../store/entities/user/user.graphql';
import {AccountStatus, UserDetail, userName, userStatus} from '../../../../store/entities/user/user.model';
import {fetchRoles, RoleChoice} from '../../../../store/entities/role/role.model';
import {EditUserComponent, EditUserDialogData} from './edit-user/edit-user.component';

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

interface Consent { uid: string; document: string; version: string; acceptedAt: string; ipAddress: string; }

/** One account: its details from the store, its roles, and the actions an administrator may take on it. */
@Component({
  selector: 'user-detail',
  standalone: true,
  imports: [SharedModule, RecordHistoryComponent],
  templateUrl: './user-detail.component.html',
  styleUrl: './user-detail.component.scss',
})
export class UserDetailComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly graphqlService = inject(GraphqlService);
  private readonly notificationService = inject(NotificationService);
  private readonly settingsService = inject(SettingsService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly uid = inject(ActivatedRoute).snapshot.paramMap.get('uid') ?? '';
  protected readonly dateTime = dateTime; protected readonly dateOnly = dateOnly; protected readonly enumLabel = enumLabel;
  protected readonly storeEntity = StoreItemEntity.user;

  protected readonly user = toSignal(this.store.select(selectFilterStoreItem(this.storeEntity, {uid: this.uid})), {initialValue: undefined}) as
    () => UserDetail | undefined;
  protected readonly busy = signal<string | null>(null);
  protected readonly name = computed(() => { const u = this.user(); return u ? userName(u) : ''; });
  protected readonly badge = computed(() => { const u = this.user(); return u ? userStatus(u) : {label: '', tone: 'neutral'}; });

  protected readonly groups = [{key: 'access' as const, label: 'Access'}, {key: 'security' as const, label: 'Security'}];

  protected readonly roleNames = computed(() => (this.user()?.roles ?? []).map(r => r.name).join(', '));
  protected readonly roles = signal<RoleChoice[]>([]);
  protected readonly roleUids = signal<string[]>([]);
  protected readonly rolesChanged = computed(() => {
    const saved = (this.user()?.roles ?? []).map(r => r.uid).sort().join(), current = [...this.roleUids()].sort().join();
    return saved !== current;
  });

  protected readonly tab = signal<'logins' | 'consents' | 'history'>('logins');
  protected readonly tabs = computed<Array<{key: 'logins' | 'consents' | 'history'; label: string; disabled?: boolean}>>(() => [
    {key: 'logins', label: 'Sign-ins', disabled: !this.auth.hasPermission('can_view_login_history')},
    {key: 'consents', label: 'Consents'}, {key: 'history', label: 'Change history', disabled: !this.auth.hasPermission('can_view_audit_logs')},
  ]);

  // Sign-ins: the NCC table, filtered to this person.
  loginQuery = USER_LOGINS;
  loginEntity = StoreItemEntity.loginHistory;
  loginVariables = {userUid: this.uid};
  loginSearchDto = {pageableParam: {...initializedPageableParameter, sortBy: 'loggedInAt'}};
  loginColumns: TableColumn[] = [
    {keyword: 'loggedInAt', title: 'When', type: TableColumnType.date},
    {keyword: 'modDevice', title: 'Device'},
    {keyword: 'modIp', title: 'IP address'},
  ];
  loginMapFunction = (row: any) => ({
    ...row,
    modDevice: row?.label || [row?.browser, row?.os].filter(Boolean).join(' on ') || '—',
    modIp: row?.ipAddress || '—',
  });

  protected readonly consents = signal<Consent[]>([]);
  protected readonly consentColumns: DataColumn[] = [{key: 'document', label: 'Document'}, {key: 'version', label: 'Version'}, {key: 'when', label: 'Accepted'}, {key: 'ip', label: 'IP address'}];
  protected readonly consentRows = computed(() => this.consents().map(c => ({uid: c.uid, document: enumLabel(c.document), version: c.version, when: dateTime(c.acceptedAt), ip: c.ipAddress || '—'})));

  constructor() {
    // The picker starts from the saved roles, and again after every save re-reads the account.
    effect(() => this.roleUids.set((this.user()?.roles ?? []).map(r => r.uid)));
  }

  ngOnInit(): void {
    this.load();
    if (this.auth.hasPermission('can_view_roles')) fetchRoles(this.graphqlService).subscribe(roles => this.roles.set(roles));
    void this.loadConsents();
  }

  protected actions(group: 'access' | 'security'): UserAction[] {
    const user = this.user();
    return user ? ACTIONS.filter(a => a.group === group && this.auth.hasPermission(a.permission) && a.when(user)) : [];
  }

  /** Read the account into the store; the roles picker starts from what it holds. */
  load(): void {
    this.store.dispatch(StoreItemActions.getStoreItems({
      query: USER_DETAIL,
      entity: this.storeEntity,
      filtering: {uid: this.uid},
      isNotFiltering: true,
      useUpsert: true,
    }));
  }

  private async loadConsents(): Promise<void> {
    const response: any = await this.graphqlService.query({query: USER_CONSENTS, variables: {userUid: this.uid}});
    const result = response?.data?.getUserConsents;
    if (result?.status) this.consents.set(result.dataList ?? []);
  }

  async run(action: UserAction): Promise<void> {
    const user = this.user(); if (!user || this.busy()) return;
    if (action.confirm) {
      const {isConfirmed} = await this.notificationService.confirmation({title: action.confirm.title, message: action.confirm.message});
      if (!isConfirmed) return;
    }
    this.busy.set(action.key);
    try {
      const {document, variables} = action.run(user);
      await this.mutate(document, variables);
    } finally {
      this.busy.set(null);
    }
  }

  async saveRoles(): Promise<void> {
    this.busy.set('roles');
    try {
      await this.mutate(ASSIGN_ROLES_TO_USER, {input: {userUid: this.uid, roleUids: this.roleUids()}});
    } finally {
      this.busy.set(null);
    }
  }

  /** Run an account mutation, report its answer, and re-read the account. */
  private async mutate(mutation: DocumentNode, variables: Record<string, unknown>): Promise<void> {
    const response: any = await this.graphqlService.mutate({mutation, variables});
    const result = firstResult(response?.data);
    if (result?.status) {
      this.notificationService.successMessage(result?.message);
      this.load();
    } else {
      this.notificationService.errorMessage(result?.message);
    }
  }

  openEdit(): void {
    const user = this.user(); if (!user) return;
    this.settingsService.openDialogModal({
      component: EditUserComponent,
      width: '640px',
      data: {user, entity: this.storeEntity} as EditUserDialogData,
    });
  }
}
