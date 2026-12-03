import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, CheckboxComponent, ConfirmService, DialogComponent, EmptyDataComponent, InputComponent, ModalHeaderComponent, SelectComponent,
  SelectOption, StatusChipComponent,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {editor} from '../../../shared/components/admin/editor';
import {ROLE_CHOICES} from '../../../store/entities/user-management/roles.graphql';
import {
  CREATE_LDAP_CONFIG, DELETE_LDAP_CONFIG, LDAP_CONFIGS, PULL_LDAP_USERS, UPDATE_LDAP_CONFIG,
} from '../../../store/entities/system-configuration/directory.graphql';

interface Directory {
  uid: string; name: string; ldapUrl: string; bindDn: string; searchBase: string; emailAttribute: string; emailDomain: string;
  isActive: boolean; hasBindPassword: boolean; defaultRole: {uid: string; name: string} | null;
}
const blank = () => ({name: '', ldapUrl: 'ldaps://', bindDn: '', bindPassword: '', searchBase: '', emailAttribute: 'mail', emailDomain: '',
  defaultRoleUid: null as string | null, isActive: true});

/** LDAP directories people can sign in with, matched by email domain. */
@Component({
  selector: 'pcw-company-directory-page',
  standalone: true,
  imports: [FormsModule, ButtonComponent, CheckboxComponent, DialogComponent, EmptyDataComponent, InputComponent, ModalHeaderComponent, SelectComponent,
    StatusChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './company-directory.component.html',
  styleUrl: './company-directory.component.scss',
})
export class CompanyDirectoryComponent {
  private readonly api = inject(ApiService);
  private readonly access = inject(AccessService);
  private readonly toast = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);

  protected readonly directories = signal<Directory[]>([]);
  protected readonly roles = signal<Array<{uid: string; name: string}>>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal<string | null>(null);
  protected readonly edit = editor(blank);
  protected readonly canManage = computed(() => this.access.can('can_manage_ldap_config'));
  protected readonly canPull = computed(() => this.access.can('can_pull_ldap_users'));
  protected readonly roleOptions = computed<SelectOption<string | null>[]>(() => [{value: null, label: 'None'}, ...this.roles().map(r => ({value: r.uid, label: r.name}))]);

  constructor() {
    void this.load();
    // The role list needs can_view_roles; without it the picker offers only "None" and keeps the saved role.
    if (this.access.can('can_view_roles')) {
      this.api.page<{uid: string; name: string}>(ROLE_CHOICES, {size: 200, sortBy: 'name', sortDirection: 'ASC'}, {filtering: {active: true}})
        .then(page => this.roles.set(page.items), () => undefined);
    }
  }

  private async load(): Promise<void> {
    try { this.directories.set(await this.api.list<Directory>(LDAP_CONFIGS)); this.error.set(null); }
    catch (e) { this.error.set(errorMessage(e)); } finally { this.loading.set(false); }
  }

  protected need(value: string, message: string): string | null { return this.edit.tried() && !value.trim() ? message : null; }
  protected urlError(): string | null {
    return this.edit.tried() && !/^ldaps?:\/\/\S+$/i.test(this.edit.form.ldapUrl.trim()) ? 'Start with ldap:// or ldaps://, then the server.' : null;
  }
  protected hasPassword(): boolean { return !!this.directories().find(d => d.uid === this.edit.uid())?.hasBindPassword; }

  protected open(d: Directory): void {
    if (d.defaultRole && !this.roles().some(r => r.uid === d.defaultRole!.uid)) this.roles.update(list => [...list, d.defaultRole!]);
    this.edit.start(d.uid, {name: d.name, ldapUrl: d.ldapUrl, bindDn: d.bindDn, searchBase: d.searchBase, emailAttribute: d.emailAttribute,
      emailDomain: d.emailDomain, defaultRoleUid: d.defaultRole?.uid ?? null, isActive: d.isActive});
  }

  protected async save(): Promise<void> {
    const f = this.edit.form; const uid = this.edit.uid();
    const valid = !!f.name.trim() && !!f.emailDomain.trim() && !!f.searchBase.trim() && !this.urlError();
    const saved = await this.edit.submit(valid, () => this.api.run(uid ? UPDATE_LDAP_CONFIG : CREATE_LDAP_CONFIG, {input: {
      ...(uid ? {uid} : {}), name: f.name.trim(), ldapUrl: f.ldapUrl.trim(), bindDn: f.bindDn.trim(), searchBase: f.searchBase.trim(),
      emailAttribute: f.emailAttribute.trim() || 'mail', emailDomain: f.emailDomain.trim().replace(/^@/, ''), isActive: f.isActive,
      ...(f.bindPassword ? {bindPassword: f.bindPassword} : {}),
      ...(f.defaultRoleUid ? {defaultRoleUid: f.defaultRoleUid} : uid ? {clearDefaultRole: true} : {}),
    }}));
    if (saved) { this.toast.successSnackbar('Directory saved.'); await this.load(); }
  }

  protected async remove(d: Directory): Promise<void> {
    if (!await this.confirm.ask({title: `Delete ${d.name}?`, tone: 'rose', confirmLabel: 'Delete',
      message: `People @${d.emailDomain} can no longer sign in with their company password.`})) return;
    await this.act(`delete:${d.uid}`, () => this.api.run(DELETE_LDAP_CONFIG, {uid: d.uid}));
  }

  protected async pull(d: Directory): Promise<void> {
    if (!await this.confirm.ask({title: `Import people from ${d.name}?`, confirmLabel: 'Import',
      message: 'Everyone found under the search base gets an account. Existing accounts are left as they are.'})) return;
    await this.act(`pull:${d.uid}`, () => this.api.run(PULL_LDAP_USERS, {configUid: d.uid}));
  }

  private async act(key: string, call: () => Promise<{message: string}>): Promise<void> {
    this.busy.set(key);
    try { const {message} = await call(); this.toast.successSnackbar(message); await this.load(); }
    catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }
}
