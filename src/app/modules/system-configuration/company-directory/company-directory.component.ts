import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {EmptyDataComponent} from '../../../shared/components/empty-data/empty-data.component';
import {StatusChipComponent} from '../../../shared/components/status-chip/status-chip.component';
import {ApiService, errorMessage} from '../../../services/api.service';
import {AccessService} from '../../../services/access.service';
import {DialogService} from '../../../services/dialog.service';
import {NotificationService} from '../../../services/notification.service';
import {ROLE_CHOICES} from '../../../store/entities/user-management/roles.graphql';
import {DELETE_LDAP_CONFIG, LDAP_CONFIGS, PULL_LDAP_USERS} from '../../../store/entities/system-configuration/directory.graphql';
import {Directory, DirectoryFormData} from './directory.model';
import {DirectoryFormComponent} from './directory-form/directory-form.component';

/** LDAP directories people can sign in with, matched by email domain. */
@Component({
  selector: 'pcw-company-directory-page',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, EmptyDataComponent, StatusChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './company-directory.component.html',
  styleUrl: './company-directory.component.scss',
})
export class CompanyDirectoryComponent {
  private readonly api = inject(ApiService);
  private readonly access = inject(AccessService);
  private readonly toast = inject(NotificationService);
  private readonly dialog = inject(DialogService);

  protected readonly directories = signal<Directory[]>([]);
  private readonly roles = signal<Array<{uid: string; name: string}>>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal<string | null>(null);
  protected readonly canManage = computed(() => this.access.can('can_manage_ldap_config'));
  protected readonly canPull = computed(() => this.access.can('can_pull_ldap_users'));

  constructor() {
    void this.load();
    // The role list needs can_view_roles; without it the picker offers only "None" and the saved role.
    if (this.access.can('can_view_roles')) {
      this.api.page<{uid: string; name: string}>(ROLE_CHOICES, {size: 200, sortBy: 'name', sortDirection: 'ASC'}, {filtering: {active: true}})
        .then(page => this.roles.set(page.items), () => undefined);
    }
  }

  private async load(): Promise<void> {
    try { this.directories.set(await this.api.list<Directory>(LDAP_CONFIGS)); this.error.set(null); }
    catch (e) { this.error.set(errorMessage(e)); } finally { this.loading.set(false); }
  }

  protected async open(directory: Directory | null): Promise<void> {
    const saved = await this.dialog.open<boolean, DirectoryFormData>({
      component: DirectoryFormComponent, data: {directory, roles: this.roles()}, width: '600px',
    });
    if (saved) await this.load();
  }

  protected async remove(d: Directory): Promise<void> {
    if (!await this.dialog.confirmation({title: `Delete ${d.name}?`, tone: 'rose', confirmLabel: 'Delete',
      message: `People @${d.emailDomain} can no longer sign in with their company password.`})) return;
    await this.act(`delete:${d.uid}`, () => this.api.run(DELETE_LDAP_CONFIG, {uid: d.uid}));
  }

  protected async pull(d: Directory): Promise<void> {
    if (!await this.dialog.confirmation({title: `Import people from ${d.name}?`, confirmLabel: 'Import',
      message: 'Everyone found under the search base gets an account. Existing accounts are left as they are.'})) return;
    await this.act(`pull:${d.uid}`, () => this.api.run(PULL_LDAP_USERS, {configUid: d.uid}));
  }

  private async act(key: string, call: () => Promise<{message: string}>): Promise<void> {
    this.busy.set(key);
    try { const {message} = await call(); this.toast.successSnackbar(message); await this.load(); }
    catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }
}
