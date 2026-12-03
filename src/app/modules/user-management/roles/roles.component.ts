import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {Router} from '@angular/router';
import {MatButton} from '@angular/material/button';
import {MatIcon} from '@angular/material/icon';
import {DataTableComponent} from '../../../shared/components/data-table/data-table.component';
import {DataColumn} from '../../../shared/components/data-table/data-table.model';
import {SearchFieldComponent} from '../../../shared/components/search-field/search-field.component';
import {ApiService} from '../../../services/api.service';
import {DialogService} from '../../../services/dialog.service';
import {RoleFormComponent} from './role-form/role-form.component';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {ROLES_PAGE} from '../../../store/entities/user-management/roles.graphql';

interface RoleRow { uid: string; name: string; description: string; isSystem: boolean; active: boolean; permissionCount: number; userCount: number; }

@Component({
  selector: 'pcw-roles-page',
  standalone: true,
  imports: [MatButton, MatIcon, DataTableComponent, SearchFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './roles.component.html',
  styleUrl: './roles.component.scss',
})
export class RolesComponent {
  protected readonly access = inject(AccessService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(NotificationService);
  private readonly dialog = inject(DialogService);

  protected readonly roles = pagedList(request => this.api.page<RoleRow>(ROLES_PAGE, request, {filtering: {search: request.search}}),
    {sort: {key: 'name', direction: 'asc'}});
  protected readonly columns: DataColumn[] = [
    {key: 'name', label: 'Role', sortable: true}, {key: 'permissions', label: 'Permissions', align: 'right'},
    {key: 'users', label: 'People', align: 'right'}, {key: 'kind', label: '', type: 'chip'},
  ];
  protected readonly rows = computed(() => this.roles.rows().map(role => ({
    uid: role.uid, name: {text: role.name, sub: role.description || undefined, strong: true},
    permissions: role.permissionCount ?? 0, users: role.userCount ?? 0,
    kind: role.isSystem ? {label: 'Built in', tone: 'neutral'} : !role.active ? {label: 'Inactive', tone: 'neutral'} : null,
  })));

  protected open(row: {uid: string}): void { void this.router.navigate(['/admin/roles', row.uid]); }

  protected async create(): Promise<void> {
    const uid = await this.dialog.open<string>({component: RoleFormComponent, width: '480px'});
    if (!uid) return;
    this.toast.successSnackbar('Role created. Now choose its permissions.');
    void this.router.navigate(['/admin/roles', uid]);
  }
}
