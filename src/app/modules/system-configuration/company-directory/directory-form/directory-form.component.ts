import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../shared/helpers/forms';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {NotificationService} from '../../../../services/notification.service';
import {CREATE_LDAP_CONFIG, UPDATE_LDAP_CONFIG} from '../../../../store/entities/system-configuration/directory.graphql';
import {DirectoryFormData} from '../directory.model';

/** Add or edit an LDAP directory people sign in with, matched by email domain. Closes with true once saved. */
@Component({
  selector: 'pcw-directory-form',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './directory-form.component.html',
})
export class DirectoryFormComponent implements DialogCloseGuard {
  private readonly data = inject<DirectoryFormData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<DirectoryFormComponent, boolean>);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);

  protected readonly directory = this.data.directory;
  private readonly d = this.directory;
  /** The saved role stays choosable even when the role list couldn't be read (no can_view_roles). */
  protected readonly roles = this.d?.defaultRole && !this.data.roles.some(r => r.uid === this.d!.defaultRole!.uid)
    ? [...this.data.roles, this.d.defaultRole] : this.data.roles;
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: [this.d?.name ?? '', AppValidators.requiredText],
    emailDomain: [this.d?.emailDomain ?? '', [AppValidators.requiredText, AppValidators.domain]],
    ldapUrl: [this.d?.ldapUrl ?? 'ldaps://', [AppValidators.requiredText, AppValidators.ldapUrl]],
    bindDn: [this.d?.bindDn ?? ''],
    bindPassword: [''],
    searchBase: [this.d?.searchBase ?? '', AppValidators.requiredText],
    emailAttribute: [this.d?.emailAttribute ?? 'mail'],
    defaultRoleUid: [this.d?.defaultRole?.uid ?? null as string | null],
    isActive: [this.d?.isActive ?? true],
  });
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  protected async save(formEl: HTMLElement): Promise<void> {
    if (this.saving() || !readyToSubmit(this.form, formEl)) return;
    const f = this.form.getRawValue();
    this.saving.set(true); this.serverError.set(null);
    try {
      await this.api.run(this.d ? UPDATE_LDAP_CONFIG : CREATE_LDAP_CONFIG, {input: {
        ...(this.d ? {uid: this.d.uid} : {}), name: f.name.trim(), ldapUrl: f.ldapUrl.trim(), bindDn: f.bindDn.trim(), searchBase: f.searchBase.trim(),
        emailAttribute: f.emailAttribute.trim() || 'mail', emailDomain: f.emailDomain.trim().replace(/^@/, ''), isActive: f.isActive,
        ...(f.bindPassword ? {bindPassword: f.bindPassword} : {}),
        ...(f.defaultRoleUid ? {defaultRoleUid: f.defaultRoleUid} : this.d ? {clearDefaultRole: true} : {}),
      }});
      this.toast.successSnackbar('Directory saved.');
      this.ref.close(true);
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }
}
