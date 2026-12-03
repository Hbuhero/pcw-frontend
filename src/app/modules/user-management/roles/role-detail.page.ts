import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {ButtonComponent, ConfirmService, InputComponent, SearchFieldComponent, StatusChipComponent, TextareaComponent} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {ADMIN_STYLES} from '../../../shared/components/admin/admin.styles';
import {
  ASSIGN_PERMISSIONS_TO_ROLE, DELETE_ROLE, PERMISSION_GROUPS, ROLE_DETAIL, UPDATE_ROLE,
} from '../../../store/entities/user-management/roles.graphql';

interface Permission { uid: string; code: string; name: string; description: string; accessLevel: string | null; }
interface PermissionGroup { uid: string; name: string; description: string; permissions: Permission[]; }
interface Role {
  uid: string; name: string; description: string; isSystem: boolean; active: boolean; permissionCount: number; userCount: number;
  permissions: Array<{uid: string; code: string}>;
}

/** One role: its name and the permissions it grants, grouped as the backend groups them. */
@Component({
  selector: 'pcw-role-detail-page',
  standalone: true,
  imports: [FormsModule, RouterLink, ButtonComponent, InputComponent, SearchFieldComponent, StatusChipComponent, TextareaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a routerLink="/admin/roles" class="back">← All roles</a>
    @if (error()) {
      <p class="server-error" role="alert">{{ error() }}</p>
    } @else if (role(); as r) {
      <section class="card stack">
        <header>
          <div><h2>{{ r.name }}</h2><p>{{ r.userCount }} {{ r.userCount === 1 ? 'person has' : 'people have' }} this role.</p></div>
          @if (r.isSystem) { <ea-status-chip tone="neutral">Built in</ea-status-chip> }
        </header>
        @if (canEdit()) {
          <div class="grid-2">
            <ea-input label="Name" name="name" [(ngModel)]="name"/>
            <ea-textarea label="What it is for" name="description" [rows]="2" [(ngModel)]="description"/>
          </div>
          <div class="actions">
            @if (access.can('can_delete_role') && !r.isSystem) {
              <ea-button variant="ghost" size="md" icon="trash" [disabled]="!!busy()" [busy]="busy() === 'delete'" (pressed)="remove()">Delete role</ea-button>
            }
            <ea-button variant="secondary" size="md" [disabled]="!detailsChanged() || !!busy()" [busy]="busy() === 'details'" (pressed)="saveDetails()">Save name</ea-button>
          </div>
        } @else if (r.description) { <p class="muted">{{ r.description }}</p> }
      </section>

      <section class="card stack">
        <header>
          <div><h2>Permissions</h2><p>{{ selected().size }} of {{ total() }} granted.</p></div>
          <ea-search-field label="Filter" placeholder="Find a permission" [ngModel]="filter()" (ngModelChange)="filter.set($event)"/>
        </header>
        @for (group of visibleGroups(); track group.uid) {
          <fieldset [disabled]="!canAssign()">
            <legend>
              <span>{{ group.name }}</span>
              @if (canAssign()) {
                <button type="button" class="link" (click)="toggleGroup(group, !allOn(group))">{{ allOn(group) ? 'Clear all' : 'Select all' }}</button>
              }
            </legend>
            <div class="perms">
              @for (permission of group.permissions; track permission.uid) {
                <label class="perm">
                  <input type="checkbox" [checked]="selected().has(permission.uid)" (change)="toggle(permission.uid, $any($event.target).checked)"/>
                  <span><strong>{{ permission.name }}</strong><small>{{ permission.description || permission.code }}</small></span>
                </label>
              }
            </div>
          </fieldset>
        }
        @if (canAssign()) {
          <div class="actions sticky">
            <ea-button variant="secondary" size="md" [disabled]="!permissionsChanged()" (pressed)="resetPermissions()">Discard</ea-button>
            <ea-button size="md" [disabled]="!permissionsChanged()" [busy]="busy() === 'permissions'" (pressed)="savePermissions()">Save permissions</ea-button>
          </div>
        }
      </section>
    } @else { <p class="muted">Loading…</p> }
  `,
  styles: [ADMIN_STYLES, `
    .back { color:var(--color-accent-ink); text-decoration:none; font-size:14px; font-weight:500; }
    fieldset { margin:0; padding:16px; border:1px solid var(--color-border); border-radius:8px; min-width:0; }
    legend { display:flex; gap:12px; align-items:center; padding:0 6px; font-weight:600; font-size:15px; }
    .perms { display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:8px 16px; }
    .perm { display:flex; gap:10px; align-items:flex-start; padding:6px; border-radius:6px; cursor:pointer; }
    .perm:hover { background:var(--color-surface-subtle); } fieldset:disabled .perm { cursor:default; }
    .perm span { display:grid; gap:2px; min-width:0; } .perm strong { font-weight:500; font-size:14px; }
    .perm small { color:var(--color-text-secondary); font-size:12px; line-height:16px; overflow-wrap:anywhere; }
    input[type=checkbox] { width:18px; height:18px; margin-top:2px; accent-color:var(--color-accent-ink); flex:none; }
    .link { border:0; background:none; padding:0; font:500 13px var(--font); color:var(--color-accent-ink); cursor:pointer; }
    .sticky { position:sticky; bottom:0; padding:12px 0 0; background:var(--color-surface); }
  `],
})
export class RoleDetailPage {
  protected readonly access = inject(AccessService);
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly toast = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);
  private readonly uid = inject(ActivatedRoute).snapshot.paramMap.get('uid') ?? '';

  protected readonly role = signal<Role | null>(null);
  protected readonly groups = signal<PermissionGroup[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal<string | null>(null);
  protected readonly name = signal(''); protected readonly description = signal('');
  protected readonly selected = signal(new Set<string>());
  protected readonly filter = signal('');

  protected readonly canEdit = computed(() => this.access.can('can_edit_role') && !this.role()?.isSystem);
  protected readonly canAssign = computed(() => this.access.can('can_assign_role_permissions'));
  protected readonly total = computed(() => this.groups().reduce((sum, g) => sum + g.permissions.length, 0));
  protected readonly detailsChanged = computed(() => {
    const r = this.role(); return !!r && (this.name().trim() !== r.name || this.description().trim() !== r.description);
  });
  protected readonly permissionsChanged = computed(() => {
    const saved = (this.role()?.permissions ?? []).map(p => p.uid).sort().join(); return saved !== [...this.selected()].sort().join();
  });
  protected readonly visibleGroups = computed(() => {
    const term = this.filter().trim().toLowerCase();
    if (!term) return this.groups();
    return this.groups()
      .map(g => ({...g, permissions: g.permissions.filter(p => `${p.name} ${p.code} ${p.description}`.toLowerCase().includes(term))}))
      .filter(g => g.permissions.length);
  });

  constructor() { void this.load(); }

  private async load(): Promise<void> {
    try {
      const [role, groups] = await Promise.all([
        this.api.one<Role>(ROLE_DETAIL, {uid: this.uid}),
        this.api.list<PermissionGroup>(PERMISSION_GROUPS),
      ]);
      this.groups.set(groups); this.apply(role);
    } catch (e) { this.error.set(errorMessage(e)); }
  }

  private apply(role: Role): void {
    this.role.set(role); this.name.set(role.name); this.description.set(role.description ?? '');
    this.selected.set(new Set((role.permissions ?? []).map(p => p.uid)));
  }

  protected allOn(group: PermissionGroup): boolean { return group.permissions.every(p => this.selected().has(p.uid)); }
  protected toggle(uid: string, on: boolean): void {
    this.selected.update(set => { const next = new Set(set); if (on) next.add(uid); else next.delete(uid); return next; });
  }
  protected toggleGroup(group: PermissionGroup, on: boolean): void { group.permissions.forEach(p => this.toggle(p.uid, on)); }
  protected resetPermissions(): void { const r = this.role(); if (r) this.selected.set(new Set(r.permissions.map(p => p.uid))); }

  protected async saveDetails(): Promise<void> {
    this.busy.set('details');
    try {
      await this.api.run(UPDATE_ROLE, {input: {uid: this.uid, name: this.name().trim(), description: this.description().trim()}});
      this.toast.successSnackbar('Role saved.'); this.apply(await this.api.one<Role>(ROLE_DETAIL, {uid: this.uid}));
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }

  protected async savePermissions(): Promise<void> {
    const role = this.role(); if (!role) return;
    if (role.userCount > 0 && !await this.confirm.ask({title: 'Change what this role allows?',
      message: `This applies straight away to the ${role.userCount} ${role.userCount === 1 ? 'person' : 'people'} with this role.`, confirmLabel: 'Save permissions'})) return;
    this.busy.set('permissions');
    try {
      const {message} = await this.api.run(ASSIGN_PERMISSIONS_TO_ROLE, {input: {uid: this.uid, permissionUids: [...this.selected()]}});
      this.toast.successSnackbar(message); this.apply(await this.api.one<Role>(ROLE_DETAIL, {uid: this.uid}));
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }

  protected async remove(): Promise<void> {
    const role = this.role(); if (!role) return;
    if (!await this.confirm.ask({title: `Delete ${role.name}?`, message: role.userCount
      ? `${role.userCount} ${role.userCount === 1 ? 'person loses' : 'people lose'} the permissions this role gives.` : 'Nobody has this role.', confirmLabel: 'Delete role'})) return;
    this.busy.set('delete');
    try {
      const {message} = await this.api.run(DELETE_ROLE, {uid: this.uid});
      this.toast.successSnackbar(message); void this.router.navigate(['/admin/roles']);
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }
}
