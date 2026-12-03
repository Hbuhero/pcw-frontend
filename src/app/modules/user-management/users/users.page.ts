import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {Router} from '@angular/router';
import {
  ButtonComponent, CheckboxComponent, ChipGroupComponent, ChoiceOption, DataColumn, DataTableComponent, DialogComponent, DrawerComponent,
  InputComponent, ModalHeaderComponent, SearchFieldComponent, SelectComponent, SelectOption,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {ADMIN_STYLES} from '../../../shared/components/admin/admin.styles';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {dateTime, saveBase64} from '../../../shared/helpers/format';
import {CREATE_USER, EXPORT_USERS, LDAP_CONFIG_CHOICES, PULL_LDAP_USERS, USERS_PAGE} from '../../../store/entities/user-management/users.graphql';
import {ROLE_CHOICES} from '../../../store/entities/user-management/roles.graphql';
import {RoleChoice, STATUS_FILTERS, UserRow, userName, userStatus} from '../user.model';

interface InviteDraft { firstName: string; middleName: string; lastName: string; email: string; phone: string; roleUids: string[]; sendInvitation: boolean; }
const blankInvite = (): InviteDraft => ({firstName: '', middleName: '', lastName: '', email: '', phone: '', roleUids: [], sendInvitation: true});

@Component({
  selector: 'pcw-users-page',
  standalone: true,
  imports: [FormsModule, ButtonComponent, CheckboxComponent, ChipGroupComponent, DataTableComponent, DialogComponent, DrawerComponent,
    InputComponent, ModalHeaderComponent, SearchFieldComponent, SelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="intro">Everyone who can sign in to Portico. Invite people, give them roles, and lock or restore their access.</p>
    <section class="card stack">
      <div class="toolbar">
        <ea-search-field class="grow" label="Search" placeholder="Name, email or phone" width="100%" [ngModel]="users.search()" (ngModelChange)="users.setSearch($event)"/>
        <ea-select label="Status" [options]="statusOptions" [ngModel]="status()" (ngModelChange)="setStatus($event)"/>
        <ea-select label="Role" placeholder="Any role" [options]="roleOptions()" [ngModel]="roleUid()" (ngModelChange)="setRole($event)"/>
      </div>
      <div class="actions">
        @if (access.can('can_export_users')) {
          <ea-select label="Export as" [options]="formats" [(ngModel)]="format"/>
          <ea-button variant="secondary" size="md" icon="download" [busy]="exporting()" (pressed)="export()">Export</ea-button>
        }
        @if (access.can('can_pull_ldap_users')) {
          <ea-button variant="secondary" size="md" icon="users" (pressed)="openImport()">Import from directory</ea-button>
        }
        @if (access.can('can_create_user')) {
          <ea-button size="md" icon="plus" (pressed)="openInvite()">Invite user</ea-button>
        }
      </div>
      <ea-data-table label="Users" [columns]="columns" [rows]="rows()" [clickable]="true" (rowClick)="open($any($event))"
        [loading]="users.loading()" [error]="users.error()" (retry)="users.reload()"
        [total]="users.total()" [page]="users.page()" [pageSize]="users.size()" (pageChange)="users.setPage($event)"
        [pageSizeOptions]="[15, 30, 50]" (pageSizeChange)="users.setSize($event)"
        [sort]="users.sort()" (sortChange)="users.setSort($event)"
        emptyTitle="No users match" emptyBody="Try another search or status."/>
    </section>

    <ea-drawer [open]="inviteOpen()" title="Invite user" sub="They get an email with a link to choose their password." [width]="520" (close)="inviteOpen.set(false)">
      <form id="invite-form" class="stack" (ngSubmit)="invite()" novalidate>
        <div class="grid-2">
          <ea-input label="First name" name="firstName" [required]="true" [(ngModel)]="draft.firstName" [error]="tried() && !draft.firstName.trim() ? 'Enter a first name.' : null"/>
          <ea-input label="Last name" name="lastName" [required]="true" [(ngModel)]="draft.lastName" [error]="tried() && !draft.lastName.trim() ? 'Enter a last name.' : null"/>
        </div>
        <ea-input label="Middle name" name="middleName" [(ngModel)]="draft.middleName"/>
        <ea-input label="Official email" type="email" name="email" [required]="true" [(ngModel)]="draft.email"
                  [error]="tried() && !validEmail() ? 'Enter a valid email address.' : null"/>
        <ea-input label="Phone" type="tel" name="phone" [(ngModel)]="draft.phone"/>
        <div class="stack">
          <span class="label">Roles</span>
          <ea-chip-group name="roles" [multiple]="true" [options]="roleChips()" [(ngModel)]="draft.roleUids"/>
        </div>
        <ea-checkbox name="sendInvitation" label="Email the invitation now" [(ngModel)]="draft.sendInvitation"/>
        @if (inviteError()) { <p class="server-error" role="alert">{{ inviteError() }}</p> }
      </form>
      <div footer class="actions">
        <ea-button variant="secondary" size="md" (pressed)="inviteOpen.set(false)">Cancel</ea-button>
        <ea-button size="md" [busy]="saving()" (pressed)="invite()">Invite</ea-button>
      </div>
    </ea-drawer>

    <ea-dialog [open]="importOpen()" [width]="460" ariaLabel="Import users from the directory" (close)="importOpen.set(false)">
      <ea-modal-header title="Import from directory" sub="Create accounts for directory (LDAP) users who don't have one yet." (close)="importOpen.set(false)"/>
      <div class="dialog-body">
        @if (ldapOptions().length) {
          <ea-select label="Directory" [options]="ldapOptions()" [(ngModel)]="ldapUid"/>
        } @else {
          <p class="muted">No directory is configured. Add one under System configuration → Directory.</p>
        }
        @if (importError()) { <p class="server-error" role="alert">{{ importError() }}</p> }
        <div class="actions">
          <ea-button variant="secondary" size="md" (pressed)="importOpen.set(false)">Cancel</ea-button>
          <ea-button size="md" [disabled]="!ldapUid()" [busy]="saving()" (pressed)="pull()">Import</ea-button>
        </div>
      </div>
    </ea-dialog>
  `,
  styles: [ADMIN_STYLES, `
    .label { font-size:14px; font-weight:500; } .dialog-body { display:grid; gap:16px; padding:0 24px 24px; }
    .actions { align-items:flex-end; }
  `],
})
export class UsersPage {
  protected readonly access = inject(AccessService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(NotificationService);

  protected readonly status = signal('all');
  protected readonly roleUid = signal<string | null>(null);
  private readonly filtering = computed(() => ({...STATUS_FILTERS[this.status()], ...(this.roleUid() ? {roleUid: this.roleUid()} : {})}));
  protected readonly users = pagedList(request => this.api.page<UserRow>(USERS_PAGE, request, {filtering: {...this.filtering(), search: request.search}}));

  protected readonly statusOptions: SelectOption<string>[] = [
    {value: 'all', label: 'All'}, {value: 'active', label: 'Active'}, {value: 'invited', label: 'Invited'}, {value: 'suspended', label: 'Suspended'},
    {value: 'blocked', label: 'Blocked'}, {value: 'inactive', label: 'Inactive'}, {value: 'deleted', label: 'Deleted'},
  ];
  protected readonly formats: SelectOption<string>[] = [{value: 'EXCEL', label: 'Excel'}, {value: 'CSV', label: 'CSV'}, {value: 'PDF', label: 'PDF'}, {value: 'WORD', label: 'Word'}];
  protected readonly format = signal('EXCEL');
  protected readonly roles = signal<RoleChoice[]>([]);
  protected readonly roleOptions = computed<SelectOption<string | null>[]>(() => [{value: null, label: 'Any role'}, ...this.roles().map(r => ({value: r.uid, label: r.name}))]);
  protected readonly roleChips = computed<ChoiceOption<string>[]>(() => this.roles().map(r => ({value: r.uid, label: r.name})));

  protected readonly columns: DataColumn[] = [
    {key: 'name', label: 'Name', sortable: true, flex: 2}, {key: 'roles', label: 'Roles', flex: 2}, {key: 'status', label: 'Status', type: 'chip'},
    {key: 'mfa', label: 'Two-factor', muted: true}, {key: 'lastLogin', label: 'Last sign-in', muted: true},
  ];
  protected readonly rows = computed(() => this.users.rows().map(user => ({
    uid: user.uid, user, name: {text: userName(user), sub: user.email, strong: true},
    roles: (user.roles ?? []).map(role => role.name).join(', ') || '—', status: userStatus(user),
    mfa: user.mfaEnabled ? 'On' : 'Off', lastLogin: dateTime(user.lastLogin),
  })));

  protected readonly exporting = signal(false); protected readonly saving = signal(false);
  protected readonly inviteOpen = signal(false); protected readonly tried = signal(false); protected readonly inviteError = signal<string | null>(null);
  protected draft: InviteDraft = blankInvite();
  protected readonly importOpen = signal(false); protected readonly importError = signal<string | null>(null);
  protected readonly ldapOptions = signal<SelectOption<string>[]>([]); protected readonly ldapUid = signal<string | null>(null);

  constructor() { void this.loadRoles(); }

  private async loadRoles(): Promise<void> {
    if (!this.access.can('can_view_roles')) return;
    try { this.roles.set((await this.api.page<RoleChoice>(ROLE_CHOICES, {size: 200, sortBy: 'name', sortDirection: 'ASC'}, {filtering: {active: true}})).items); }
    catch { /* The role filter and picker stay empty; the list still works. */ }
  }

  protected setStatus(value: string): void { this.status.set(value); void this.users.refresh(); }
  protected setRole(value: string | null): void { this.roleUid.set(value); void this.users.refresh(); }
  protected open(row: {uid: string}): void { void this.router.navigate(['/admin/users', row.uid]); }

  protected validEmail(): boolean { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.draft.email.trim()); }
  protected openInvite(): void { this.draft = blankInvite(); this.tried.set(false); this.inviteError.set(null); this.inviteOpen.set(true); }

  protected async invite(): Promise<void> {
    this.tried.set(true); this.inviteError.set(null);
    if (this.saving() || !this.draft.firstName.trim() || !this.draft.lastName.trim() || !this.validEmail()) return;
    this.saving.set(true);
    try {
      const d = this.draft;
      const {message} = await this.api.run(CREATE_USER, {input: {
        firstName: d.firstName.trim(), middleName: d.middleName.trim() || null, lastName: d.lastName.trim(), email: d.email.trim(),
        phone: d.phone.trim() || null, roleUids: d.roleUids, sendInvitation: d.sendInvitation,
      }});
      this.toast.successSnackbar(message); this.inviteOpen.set(false); void this.users.reload();
    } catch (e) { this.inviteError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }

  protected async export(): Promise<void> {
    this.exporting.set(true);
    try {
      const file = await this.api.one<{fileName: string; mimeType: string; contentBase64: string}>(EXPORT_USERS, {format: this.format(), filtering: this.filtering()});
      saveBase64(file.contentBase64, file.fileName, file.mimeType);
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.exporting.set(false); }
  }

  protected async openImport(): Promise<void> {
    this.importError.set(null); this.ldapUid.set(null); this.importOpen.set(true);
    try {
      const configs = await this.api.list<{uid: string; name: string; isActive: boolean}>(LDAP_CONFIG_CHOICES, {filtering: {isActive: true}});
      this.ldapOptions.set(configs.map(c => ({value: c.uid, label: c.name})));
      if (configs.length === 1) this.ldapUid.set(configs[0].uid);
    } catch (e) { this.importError.set(errorMessage(e)); }
  }

  protected async pull(): Promise<void> {
    const uid = this.ldapUid(); if (!uid || this.saving()) return;
    this.saving.set(true); this.importError.set(null);
    try {
      const {message} = await this.api.run(PULL_LDAP_USERS, {configUid: uid});
      this.toast.successSnackbar(message); this.importOpen.set(false); void this.users.reload();
    } catch (e) { this.importError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }
}
