import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {FormBuilder, Validators} from '@angular/forms';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {MatCheckbox} from '@angular/material/checkbox';
import {FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {readyToSubmit, trimmed} from '../../../../shared/helpers/forms';
import {SearchFieldComponent} from '../../../../shared/components/search-field/search-field.component';
import {StatusChipComponent} from '../../../../shared/components/status-chip/status-chip.component';
import {DialogService} from '../../../../services/dialog.service';
import {GraphqlService} from '../../../../services/graphql.service';
import {AuthService} from '../../../../services/auth.service';
import {NotificationService} from '../../../../services/notification.service';
import {
  ASSIGN_PERMISSIONS_TO_ROLE, DELETE_ROLE, PERMISSION_GROUPS, ROLE_DETAIL, UPDATE_ROLE,
} from '../../../../store/entities/role/role.graphql';
import {PermissionGroup, Role} from '../../../../store/entities/role/role.model';

/** One role: its name and the permissions it grants, grouped as the backend groups them. */
@Component({
  selector: 'pcw-role-detail-page',
  standalone: true,
  imports: [...FORM_IMPORTS, RouterLink, MatCheckbox, SearchFieldComponent, StatusChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './role-detail.component.html',
  styleUrl: './role-detail.component.scss',
})
export class RoleDetailComponent {
  protected readonly auth = inject(AuthService);
  private readonly graphqlService = inject(GraphqlService);
  private readonly router = inject(Router);
  private readonly toast = inject(NotificationService);
  private readonly dialog = inject(DialogService);
  private readonly uid = inject(ActivatedRoute).snapshot.paramMap.get('uid') ?? '';

  protected readonly role = signal<Role | null>(null);
  protected readonly groups = signal<PermissionGroup[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal<string | null>(null);
  protected readonly details = inject(FormBuilder).nonNullable.group({
    name: ['', [AppValidators.requiredText, Validators.maxLength(100)]],
    description: ['', Validators.maxLength(500)],
  });
  private readonly detailsValue = toSignal(this.details.valueChanges, {initialValue: this.details.getRawValue()});
  protected readonly selected = signal(new Set<string>());
  protected readonly filter = signal('');

  protected readonly canEdit = computed(() => this.auth.hasPermission('can_edit_role') && !this.role()?.isSystem);
  protected readonly canAssign = computed(() => this.auth.hasPermission('can_assign_role_permissions'));
  protected readonly total = computed(() => this.groups().reduce((sum, g) => sum + g.permissions.length, 0));
  protected readonly detailsChanged = computed(() => {
    const r = this.role(), v = this.detailsValue();
    return !!r && ((v.name ?? '').trim() !== r.name || (v.description ?? '').trim() !== (r.description ?? ''));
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
    const [roleResponse, groupsResponse]: any[] = await Promise.all([
      this.graphqlService.query({query: ROLE_DETAIL, variables: {uid: this.uid}}),
      this.graphqlService.query({query: PERMISSION_GROUPS}),
    ]);
    const role = roleResponse?.data?.getRole, groups = groupsResponse?.data?.getAllPermissionGroups;
    if (!role?.status || !role?.data) { this.error.set(role?.message || 'This role could not be found.'); return; }
    if (groups?.status) this.groups.set(groups.dataList ?? []);
    this.apply(role.data);
  }

  /** Run a role mutation; on success, report it and read the role again. */
  private async mutate(mutation: any, variables: Record<string, unknown>, done?: string): Promise<boolean> {
    const response: any = await this.graphqlService.mutate({mutation, variables});
    const result: any = response?.data ? Object.values(response.data)[0] : null;
    if (!result?.status) { this.toast.errorMessage(result?.message); return false; }
    this.toast.successMessage(done || result?.message);
    return true;
  }

  private apply(role: Role): void {
    this.role.set(role); this.details.reset({name: role.name, description: role.description ?? ''});
    if (this.auth.hasPermission('can_edit_role') && !role.isSystem) this.details.enable(); else this.details.disable();
    this.selected.set(new Set((role.permissions ?? []).map(p => p.uid)));
  }

  protected allOn(group: PermissionGroup): boolean { return group.permissions.every(p => this.selected().has(p.uid)); }
  protected toggle(uid: string, on: boolean): void {
    this.selected.update(set => { const next = new Set(set); if (on) next.add(uid); else next.delete(uid); return next; });
  }
  protected toggleGroup(group: PermissionGroup, on: boolean): void { group.permissions.forEach(p => this.toggle(p.uid, on)); }
  protected resetPermissions(): void { const r = this.role(); if (r) this.selected.set(new Set((r.permissions ?? []).map(p => p.uid))); }

  protected async saveDetails(form: HTMLElement): Promise<void> {
    if (this.busy() || !readyToSubmit(this.details, form)) return;
    this.busy.set('details');
    try {
      if (await this.mutate(UPDATE_ROLE, {input: {uid: this.uid, ...trimmed(this.details.getRawValue())}}, 'Role saved.')) await this.load();
    } finally { this.busy.set(null); }
  }

  protected async savePermissions(): Promise<void> {
    const role = this.role(); if (!role) return;
    if (role.userCount > 0 && !await this.dialog.confirmation({title: 'Change what this role allows?',
      message: `This applies straight away to the ${role.userCount} ${role.userCount === 1 ? 'person' : 'people'} with this role.`, confirmLabel: 'Save permissions'})) return;
    this.busy.set('permissions');
    try {
      if (await this.mutate(ASSIGN_PERMISSIONS_TO_ROLE, {input: {uid: this.uid, permissionUids: [...this.selected()]}})) await this.load();
    } finally { this.busy.set(null); }
  }

  protected async remove(): Promise<void> {
    const role = this.role(); if (!role) return;
    if (!await this.dialog.confirmation({tone: 'rose', title: `Delete ${role.name}?`, message: role.userCount
      ? `${role.userCount} ${role.userCount === 1 ? 'person loses' : 'people lose'} the permissions this role gives.` : 'Nobody has this role.', confirmLabel: 'Delete role'})) return;
    this.busy.set('delete');
    try {
      if (await this.mutate(DELETE_ROLE, {uid: this.uid})) void this.router.navigate(['/admin/roles']);
    } finally { this.busy.set(null); }
  }
}
