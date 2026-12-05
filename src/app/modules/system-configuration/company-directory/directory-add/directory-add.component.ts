import {Component, inject, OnInit} from '@angular/core';
import {FormGroup, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {Store} from '@ngrx/store';
import {map} from 'rxjs/operators';
import {SharedModule} from '../../../../shared/shared.module';
import {DynamicFormService} from '../../../../shared/components/dynamic-forms-components/dynamic-form.service';
import {FieldConfig, FieldType} from '../../../../shared/components/dynamic-forms-components/field.interface';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {GraphqlService} from '../../../../services/graphql.service';
import {AppState} from '../../../../store';
import {StoreItemActions} from '../../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../../store/entities/store-item/store-item.model';
import {CREATE_LDAP_CONFIG, UPDATE_LDAP_CONFIG} from '../../../../store/entities/ldap-directory/ldap-directory.graphql';
import {LdapDirectory} from '../../../../store/entities/ldap-directory/ldap-directory.model';
import {fetchRoles, toRoleOptions} from '../../../../store/entities/role/role.model';
import {resetOnSaveFailure} from '../../../../store/entities/store-item/save-failure';

export interface DirectoryAddDialogData {
  directory?: LdapDirectory;
  entity: StoreItemEntity;
}

interface DirectoryForm {
  name: string; emailDomain: string; ldapUrl: string; bindDn: string; bindPassword: string;
  searchBase: string; emailAttribute: string; defaultRoleUid: string | null; isActive: boolean;
}

/** Add or edit an LDAP directory people sign in with, matched by email domain. A blank password keeps the saved one. */
@Component({
  selector: 'directory-add',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './directory-add.component.html',
})
export class DirectoryAddComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<DirectoryAddComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly graphql = inject(GraphqlService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly data: DirectoryAddDialogData = inject(MAT_DIALOG_DATA);

  saveLoading = false;
  private readonly saveFailure = resetOnSaveFailure(this.data.entity, () => (this.saveLoading = false));
  form!: FormGroup;
  fields: FieldConfig[] = this.formFields();
  title = '';

  ngOnInit(): void {
    const d = this.data.directory;
    this.title = `${d?.uid ? 'Edit' : 'Add'} Directory`;
    this.form = this.dynamicFormService.createControl(this.fields, {
      name: d?.name ?? '', emailDomain: d?.emailDomain ?? '', ldapUrl: d?.ldapUrl ?? 'ldaps://', bindDn: d?.bindDn ?? '', bindPassword: '',
      searchBase: d?.searchBase ?? '', emailAttribute: d?.emailAttribute ?? 'mail', defaultRoleUid: d?.defaultRole?.uid ?? null, isActive: d?.isActive ?? true,
    });
  }

  submitForm(value: DirectoryForm): void {
    const uid = this.data.directory?.uid;
    this.saveLoading = true;
    this.store.dispatch(
      StoreItemActions.createUpdateStoreItem({
        mutation: uid ? UPDATE_LDAP_CONFIG : CREATE_LDAP_CONFIG,
        input: {
          ...(uid ? {uid} : {}), name: value.name.trim(), ldapUrl: value.ldapUrl.trim(), bindDn: (value.bindDn ?? '').trim(),
          searchBase: value.searchBase.trim(), emailAttribute: (value.emailAttribute ?? '').trim() || 'mail',
          emailDomain: value.emailDomain.trim().replace(/^@/, ''), isActive: !!value.isActive,
          ...(value.bindPassword ? {bindPassword: value.bindPassword} : {}),
          ...(value.defaultRoleUid ? {defaultRoleUid: value.defaultRoleUid} : uid ? {clearDefaultRole: true} : {}),
        },
        entity: this.data.entity,
        isInput: true,
      }),
    );
  }

  closeModal(): void {
    this.dialogRef.close();
  }

  private formFields(): FieldConfig[] {
    const required = [{message: 'Field is required', validator: Validators.required, name: 'required'}];
    const saved = this.data.directory?.defaultRole;
    return [
      {type: FieldType.input, inputType: 'text', label: 'Name', key: 'name', validations: required, rowClass: 'col-span-12 md:col-span-6'},
      {
        type: FieldType.input, inputType: 'text', label: 'Email Domain', key: 'emailDomain', hint: 'For example portico.co.tz', rowClass: 'col-span-12 md:col-span-6',
        validations: [...required, {message: 'Enter a domain like portico.co.tz', validator: AppValidators.domain, name: 'domain'}],
      },
      {
        type: FieldType.input, inputType: 'text', label: 'Server URL', key: 'ldapUrl', rowClass: 'col-span-12',
        validations: [...required, {message: 'Start with ldap:// or ldaps://', validator: AppValidators.ldapUrl, name: 'ldapUrl'}],
      },
      {type: FieldType.input, inputType: 'text', label: 'Bind DN', key: 'bindDn', rowClass: 'col-span-12 md:col-span-6'},
      {
        type: FieldType.input, inputType: 'password', label: 'Bind Password', key: 'bindPassword', rowClass: 'col-span-12 md:col-span-6',
        hint: this.data.directory?.hasBindPassword ? 'Saved. Leave blank to keep it.' : undefined,
      },
      {type: FieldType.input, inputType: 'text', label: 'Search Base', key: 'searchBase', validations: required, rowClass: 'col-span-12 md:col-span-8'},
      {type: FieldType.input, inputType: 'text', label: 'Email Attribute', key: 'emailAttribute', rowClass: 'col-span-12 md:col-span-4'},
      {
        type: FieldType.select, label: 'Role For New People', key: 'defaultRoleUid', rowClass: 'col-span-12',
        // the saved role stays choosable when the role list can't be read (no can_view_roles)
        options: fetchRoles(this.graphql).pipe(map(roles => [
          {value: null, name: 'None'},
          ...toRoleOptions(roles),
          ...(saved && !roles.some(r => r.uid === saved.uid) ? [{value: saved.uid, name: saved.name}] : []),
        ])),
      },
      {type: FieldType.checkbox, label: 'In use', key: 'isActive', rowClass: 'col-span-12'},
      {type: FieldType.button, label: 'Save', rowClass: 'col-span-12'},
    ];
  }
}
