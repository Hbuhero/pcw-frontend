import {Component, inject, OnInit} from '@angular/core';
import {FormGroup, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {Store} from '@ngrx/store';
import {SharedModule} from '../../../../shared/shared.module';
import {DynamicFormService} from '../../../../shared/components/dynamic-forms-components/dynamic-form.service';
import {FieldConfig, FieldType} from '../../../../shared/components/dynamic-forms-components/field.interface';
import {AppState} from '../../../../store';
import {StoreItemActions} from '../../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../../store/entities/store-item/store-item.model';
import {CREATE_EMAIL_CONFIGURATION, UPDATE_EMAIL_CONFIGURATION} from '../../../../store/entities/email-server/email-server.graphql';
import {EMAIL_SECURITY_OPTIONS, EmailSecurity, EmailServer, emailSecurity} from '../../../../store/entities/email-server/email-server.model';
import {resetOnSaveFailure} from '../../../../store/entities/store-item/save-failure';

export interface EmailServerAddDialogData {
  server?: EmailServer;
  entity: StoreItemEntity;
}

interface EmailServerForm {
  name: string; host: string; port: number; security: EmailSecurity; verifyTls: boolean;
  username: string; password: string; fromEmail: string; fromName: string; isDefault: boolean;
}

/** Add or edit an SMTP server. A blank password keeps the saved one. */
@Component({
  selector: 'email-server-add',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './email-server-add.component.html',
})
export class EmailServerAddComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<EmailServerAddComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly data: EmailServerAddDialogData = inject(MAT_DIALOG_DATA);

  saveLoading = false;
  private readonly saveFailure = resetOnSaveFailure(this.data.entity, () => (this.saveLoading = false));
  form!: FormGroup;
  fields: FieldConfig[] = this.formFields();
  title = '';

  ngOnInit(): void {
    const server = this.data.server;
    this.title = `${server?.uid ? 'Edit' : 'Add'} Mail Server`;
    this.form = this.dynamicFormService.createControl(this.fields, {
      name: server?.name ?? '', host: server?.host ?? '', port: server?.port ?? 587, security: emailSecurity(server),
      verifyTls: server?.verifyTls ?? true, username: server?.username ?? '', password: '',
      fromEmail: server?.fromEmail ?? '', fromName: server?.fromName ?? '', isDefault: server?.isDefault ?? false,
    });
  }

  submitForm(value: EmailServerForm): void {
    const uid = this.data.server?.uid;
    this.saveLoading = true;
    this.store.dispatch(
      StoreItemActions.createUpdateStoreItem({
        mutation: uid ? UPDATE_EMAIL_CONFIGURATION : CREATE_EMAIL_CONFIGURATION,
        input: {
          ...(uid ? {uid} : {}),
          name: value.name.trim(), host: value.host.trim(), port: Number(value.port), username: value.username?.trim() ?? '',
          ...(value.password ? {password: value.password} : {}),
          useTls: value.security === 'tls', useSsl: value.security === 'ssl', verifyTls: !!value.verifyTls,
          fromEmail: value.fromEmail.trim(), fromName: value.fromName?.trim() ?? '', isDefault: !!value.isDefault,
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
    return [
      {type: FieldType.input, inputType: 'text', label: 'Name', key: 'name', validations: required, rowClass: 'col-span-12'},
      {type: FieldType.input, inputType: 'text', label: 'Host', key: 'host', validations: required, rowClass: 'col-span-12 md:col-span-8'},
      {
        type: FieldType.input, inputType: 'number', label: 'Port', key: 'port', rowClass: 'col-span-12 md:col-span-4',
        validations: [...required, {message: 'Use 1 to 65535', validator: Validators.min(1), name: 'min'}, {message: 'Use 1 to 65535', validator: Validators.max(65535), name: 'max'}],
      },
      {type: FieldType.select, label: 'Encryption', key: 'security', options: EMAIL_SECURITY_OPTIONS, validations: required, rowClass: 'col-span-12 md:col-span-6'},
      {type: FieldType.checkbox, label: 'Check the server certificate', key: 'verifyTls', rowClass: 'col-span-12 md:col-span-6'},
      {type: FieldType.input, inputType: 'text', label: 'Username', key: 'username', rowClass: 'col-span-12 md:col-span-6'},
      {
        type: FieldType.input, inputType: 'password', label: 'Password', key: 'password', rowClass: 'col-span-12 md:col-span-6',
        hint: this.data.server?.hasPassword ? 'Saved. Leave blank to keep it.' : undefined,
      },
      {
        type: FieldType.input, inputType: 'email', label: 'From Email', key: 'fromEmail', rowClass: 'col-span-12 md:col-span-6',
        validations: [...required, {message: 'Enter a valid email', validator: Validators.email, name: 'email'}],
      },
      {type: FieldType.input, inputType: 'text', label: 'From Name', key: 'fromName', rowClass: 'col-span-12 md:col-span-6'},
      {type: FieldType.checkbox, label: 'Use this server by default', key: 'isDefault', rowClass: 'col-span-12'},
      {type: FieldType.button, label: 'Save', rowClass: 'col-span-12'},
    ];
  }
}
