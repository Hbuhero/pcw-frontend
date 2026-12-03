import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {Router} from '@angular/router';
import {
  ButtonComponent, DataColumn, DataTableComponent, DialogComponent, InputComponent, ModalHeaderComponent, SearchFieldComponent, TextareaComponent,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {ADMIN_STYLES} from '../../../shared/components/admin/admin.styles';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {CREATE_ROLE, ROLES_PAGE} from '../../../store/entities/user-management/roles.graphql';

interface RoleRow { uid: string; name: string; description: string; isSystem: boolean; active: boolean; permissionCount: number; userCount: number; }

@Component({
  selector: 'pcw-roles-page',
  standalone: true,
  imports: [FormsModule, ButtonComponent, DataTableComponent, DialogComponent, InputComponent, ModalHeaderComponent, SearchFieldComponent, TextareaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="intro">A role is a named set of permissions. Give people roles rather than permissions one by one.</p>
    <section class="card stack">
      <div class="toolbar">
        <ea-search-field class="grow" label="Search" placeholder="Role name" width="100%" [ngModel]="roles.search()" (ngModelChange)="roles.setSearch($event)"/>
        @if (access.can('can_create_role')) { <ea-button size="md" icon="plus" (pressed)="openCreate()">New role</ea-button> }
      </div>
      <ea-data-table label="Roles" [columns]="columns" [rows]="rows()" [clickable]="true" (rowClick)="open($any($event))"
        [loading]="roles.loading()" [error]="roles.error()" (retry)="roles.reload()"
        [total]="roles.total()" [page]="roles.page()" [pageSize]="roles.size()" (pageChange)="roles.setPage($event)"
        [sort]="roles.sort()" (sortChange)="roles.setSort($event)" emptyTitle="No roles match"/>
    </section>

    <ea-dialog [open]="createOpen()" [width]="480" ariaLabel="New role" (close)="createOpen.set(false)">
      <ea-modal-header title="New role" sub="Choose its permissions on the next screen." (close)="createOpen.set(false)"/>
      <form class="dialog-body" (ngSubmit)="create()" novalidate>
        <ea-input label="Name" name="name" [required]="true" [(ngModel)]="name" [error]="tried() && !name().trim() ? 'Enter a name.' : null"/>
        <ea-textarea label="What it is for" name="description" [rows]="3" [(ngModel)]="description"/>
        @if (error()) { <p class="server-error" role="alert">{{ error() }}</p> }
        <div class="actions">
          <ea-button variant="secondary" size="md" (pressed)="createOpen.set(false)">Cancel</ea-button>
          <ea-button type="submit" size="md" [busy]="saving()">Create role</ea-button>
        </div>
      </form>
    </ea-dialog>
  `,
  styles: [ADMIN_STYLES, `.dialog-body { display:grid; gap:16px; padding:0 24px 24px; }`],
})
export class RolesPage {
  protected readonly access = inject(AccessService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(NotificationService);

  protected readonly roles = pagedList(request => this.api.page<RoleRow>(ROLES_PAGE, request, {filtering: {search: request.search}}),
    {sort: {key: 'name', direction: 'asc'}});
  protected readonly columns: DataColumn[] = [
    {key: 'name', label: 'Role', sortable: true, flex: 2}, {key: 'permissions', label: 'Permissions', align: 'right'},
    {key: 'users', label: 'People', align: 'right'}, {key: 'kind', label: '', type: 'chip'},
  ];
  protected readonly rows = computed(() => this.roles.rows().map(role => ({
    uid: role.uid, name: {text: role.name, sub: role.description || undefined, strong: true},
    permissions: role.permissionCount ?? 0, users: role.userCount ?? 0,
    kind: role.isSystem ? {label: 'Built in', tone: 'neutral'} : !role.active ? {label: 'Inactive', tone: 'neutral'} : null,
  })));

  protected readonly createOpen = signal(false); protected readonly saving = signal(false);
  protected readonly tried = signal(false); protected readonly error = signal<string | null>(null);
  protected readonly name = signal(''); protected readonly description = signal('');

  protected open(row: {uid: string}): void { void this.router.navigate(['/admin/roles', row.uid]); }
  protected openCreate(): void { this.name.set(''); this.description.set(''); this.tried.set(false); this.error.set(null); this.createOpen.set(true); }

  protected async create(): Promise<void> {
    this.tried.set(true); this.error.set(null);
    if (!this.name().trim() || this.saving()) return;
    this.saving.set(true);
    try {
      const role = await this.api.save<{uid: string}>(CREATE_ROLE, {input: {name: this.name().trim(), description: this.description().trim()}});
      this.toast.successSnackbar('Role created. Now choose its permissions.'); this.createOpen.set(false);
      void this.router.navigate(['/admin/roles', role.uid]);
    } catch (e) { this.error.set(errorMessage(e)); } finally { this.saving.set(false); }
  }
}
