import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  ButtonComponent, CheckboxComponent, ConfirmService, DialogComponent, EmptyDataComponent, InputComponent, ModalHeaderComponent, SelectComponent,
  SelectOption, StatusChipComponent,
} from '../../../shared/ui';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {NotificationService} from '../../../services/notification.service';
import {ADMIN_STYLES} from '../../../shared/components/admin/admin.styles';
import {editor} from '../../../shared/components/admin/editor';
import {CONFIG_STYLES} from '../config.styles';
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
  template: `
    <div class="toolbar">
      <p class="intro grow">People whose email ends in a directory's domain sign in with their company password. Bring people in ahead of their first sign-in with “Import people”.</p>
      @if (canManage()) { <ea-button size="md" icon="plus" (pressed)="edit.start()">Add directory</ea-button> }
    </div>
    @if (error()) { <p class="server-error" role="alert">{{ error() }}</p> }
    @else if (loading()) { <p class="muted">Loading…</p> }
    @else {
      @for (d of directories(); track d.uid) {
        <section class="card record">
          <div class="stack-sm">
            <div class="title"><strong>{{ d.name }}</strong>
              <ea-status-chip [tone]="d.isActive ? 'green' : 'neutral'">{{ d.isActive ? 'In use' : 'Off' }}</ea-status-chip></div>
            <span class="mono">{{ d.ldapUrl }}</span>
            <span class="muted small">&#64;{{ d.emailDomain }} · searches {{ d.searchBase }}@if (d.defaultRole) { · new people get {{ d.defaultRole.name }} }</span>
          </div>
          <div class="actions">
            @if (canManage()) { <ea-button variant="ghost" size="sm" icon="trash" [busy]="busy() === 'delete:' + d.uid" (pressed)="remove(d)">Delete</ea-button> }
            @if (canPull()) { <ea-button variant="secondary" size="sm" icon="download" [disabled]="!d.isActive" [busy]="busy() === 'pull:' + d.uid" (pressed)="pull(d)">Import people</ea-button> }
            @if (canManage()) { <ea-button variant="secondary" size="sm" icon="edit" (pressed)="open(d)">Edit</ea-button> }
          </div>
        </section>
      } @empty {
        <ea-empty-data title="No directory connected" body="Everyone signs in with a Portico password."/>
      }
    }

    <ea-dialog [open]="edit.open()" [width]="600" [ariaLabel]="edit.uid() ? 'Edit directory' : 'Add directory'" (close)="edit.close()">
      <ea-modal-header [title]="edit.uid() ? 'Edit directory' : 'Add directory'" (close)="edit.close()"/>
      <form class="dialog-body" (ngSubmit)="save()" novalidate>
        <div class="grid-2">
          <ea-input label="Name" name="name" [required]="true" [(ngModel)]="edit.form.name" [error]="need(edit.form.name, 'Enter a name.')"/>
          <ea-input label="Email domain" name="emailDomain" placeholder="example.co.tz" [required]="true" [(ngModel)]="edit.form.emailDomain"
            [error]="need(edit.form.emailDomain, 'Enter the domain people sign in with.')"/>
        </div>
        <ea-input label="Server address" name="ldapUrl" placeholder="ldaps://dc1.example.co.tz:636" [required]="true" [(ngModel)]="edit.form.ldapUrl" [error]="urlError()"/>
        <div class="grid-2">
          <ea-input label="Service account (bind DN)" name="bindDn" autocomplete="off" [(ngModel)]="edit.form.bindDn"/>
          <ea-input label="Service account password" name="bindPassword" type="password" autocomplete="new-password" [(ngModel)]="edit.form.bindPassword"
            [hint]="hasPassword() ? 'Saved. Leave blank to keep it.' : null"/>
        </div>
        <ea-input label="Search base" name="searchBase" placeholder="OU=Staff,DC=example,DC=co,DC=tz" [required]="true" [(ngModel)]="edit.form.searchBase"
          [error]="need(edit.form.searchBase, 'Enter where to look for people.')"/>
        <div class="grid-2">
          <ea-input label="Email attribute" name="emailAttribute" [(ngModel)]="edit.form.emailAttribute" hint="Usually mail or userPrincipalName."/>
          <ea-select label="Role for new people" name="defaultRole" placeholder="None" [options]="roleOptions()" [(ngModel)]="edit.form.defaultRoleUid"/>
        </div>
        <ea-checkbox name="isActive" label="In use" sub="When off, these people can't sign in with their company password." [(ngModel)]="edit.form.isActive"/>
        @if (edit.error()) { <p class="server-error" role="alert">{{ edit.error() }}</p> }
        <div class="actions">
          <ea-button variant="secondary" size="md" (pressed)="edit.close()">Cancel</ea-button>
          <ea-button type="submit" size="md" [busy]="edit.saving()">Save</ea-button>
        </div>
      </form>
    </ea-dialog>
  `,
  styles: [ADMIN_STYLES, CONFIG_STYLES],
})
export class CompanyDirectoryPage {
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
