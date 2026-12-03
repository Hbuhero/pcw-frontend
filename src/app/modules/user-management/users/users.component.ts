import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {Router} from '@angular/router';
import {MatButton} from '@angular/material/button';
import {MatFormField, MatLabel} from '@angular/material/form-field';
import {MatIcon} from '@angular/material/icon';
import {MatSelect} from '@angular/material/select';
import {MatOption} from '@angular/material/core';
import {DataTableComponent} from '../../../shared/components/data-table/data-table.component';
import {DataColumn} from '../../../shared/components/data-table/data-table.model';
import {SearchFieldComponent} from '../../../shared/components/search-field/search-field.component';
import {SelectOption} from '../../../shared/interfaces/data.interfaces';
import {DialogService} from '../../../services/dialog.service';
import {InviteUserComponent} from './invite-user/invite-user.component';
import {ImportUsersComponent} from './import-users/import-users.component';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {dateTime, saveBase64} from '../../../shared/helpers/format';
import {EXPORT_USERS, USERS_PAGE} from '../../../store/entities/user-management/users.graphql';
import {ROLE_CHOICES} from '../../../store/entities/user-management/roles.graphql';
import {RoleChoice, STATUS_FILTERS, UserRow, userName, userStatus} from '../user.model';


@Component({
  selector: 'pcw-users-page',
  standalone: true,
  imports: [MatButton, MatIcon, MatFormField, MatLabel, MatSelect, MatOption, DataTableComponent, SearchFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './users.component.html',
  styleUrl: './users.component.scss',
})
export class UsersComponent {
  protected readonly access = inject(AccessService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(NotificationService);
  private readonly dialog = inject(DialogService);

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

  protected readonly columns: DataColumn[] = [
    {key: 'name', label: 'Name', sortable: true}, {key: 'roles', label: 'Roles'}, {key: 'status', label: 'Status', type: 'chip'},
    {key: 'mfa', label: 'Two-factor', muted: true}, {key: 'lastLogin', label: 'Last sign-in', muted: true},
  ];
  protected readonly rows = computed(() => this.users.rows().map(user => ({
    uid: user.uid, user, name: {text: userName(user), sub: user.email, strong: true},
    roles: (user.roles ?? []).map(role => role.name).join(', ') || '—', status: userStatus(user),
    mfa: user.mfaEnabled ? 'On' : 'Off', lastLogin: dateTime(user.lastLogin),
  })));

  protected readonly exporting = signal(false);

  constructor() { void this.loadRoles(); }

  private async loadRoles(): Promise<void> {
    if (!this.access.can('can_view_roles')) return;
    try { this.roles.set((await this.api.page<RoleChoice>(ROLE_CHOICES, {size: 200, sortBy: 'name', sortDirection: 'ASC'}, {filtering: {active: true}})).items); }
    catch { /* The role filter and picker stay empty; the list still works. */ }
  }

  protected setStatus(value: string): void { this.status.set(value); void this.users.refresh(); }
  protected setRole(value: string | null): void { this.roleUid.set(value); void this.users.refresh(); }
  protected open(row: {uid: string}): void { void this.router.navigate(['/admin/users', row.uid]); }

  protected async invite(): Promise<void> {
    const invited = await this.dialog.sheet<boolean, RoleChoice[]>({component: InviteUserComponent, data: this.roles(), width: '520px'});
    if (invited) void this.users.reload();
  }

  protected async export(): Promise<void> {
    this.exporting.set(true);
    try {
      const file = await this.api.one<{fileName: string; mimeType: string; contentBase64: string}>(EXPORT_USERS, {format: this.format(), filtering: this.filtering()});
      saveBase64(file.contentBase64, file.fileName, file.mimeType);
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.exporting.set(false); }
  }

  protected async openImport(): Promise<void> {
    if (await this.dialog.open<boolean>({component: ImportUsersComponent, width: '460px'})) void this.users.reload();
  }
}
