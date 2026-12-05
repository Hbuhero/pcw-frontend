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
import {CREATE_SMS_CONFIGURATION, UPDATE_SMS_CONFIGURATION} from '../../../../store/entities/sms-gateway/sms-gateway.graphql';
import {SmsGateway, SmsProvider} from '../../../../store/entities/sms-gateway/sms-gateway.model';
import {resetOnSaveFailure} from '../../../../store/entities/store-item/save-failure';

export interface SmsGatewayAddDialogData {
  gateway?: SmsGateway;
  providers: SmsProvider[];
  entity: StoreItemEntity;
}

interface SmsGatewayForm {
  name: string; provider: string; apiUrl: string; apiKey: string; senderId: string;
  systemId: string; serviceCode: string; username: string; isDefault: boolean;
}

/** Add or edit an SMS gateway. A blank setting falls back to the SMS_* environment value; a blank API key keeps the saved one. */
@Component({
  selector: 'sms-gateway-add',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './sms-gateway-add.component.html',
})
export class SmsGatewayAddComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<SmsGatewayAddComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly data: SmsGatewayAddDialogData = inject(MAT_DIALOG_DATA);

  saveLoading = false;
  private readonly saveFailure = resetOnSaveFailure(this.data.entity, () => (this.saveLoading = false));
  form!: FormGroup;
  fields: FieldConfig[] = this.formFields();
  title = '';

  ngOnInit(): void {
    const g = this.data.gateway;
    this.title = `${g?.uid ? 'Edit' : 'Add'} SMS Gateway`;
    this.form = this.dynamicFormService.createControl(this.fields, {
      name: g?.name ?? '', provider: g?.provider ?? this.data.providers?.[0]?.key ?? null, apiUrl: g?.apiUrl ?? '', apiKey: '',
      senderId: g?.senderId ?? '', systemId: g?.systemId ?? '', serviceCode: g?.serviceCode ?? '', username: g?.username ?? '', isDefault: g?.isDefault ?? false,
    });
  }

  submitForm(value: SmsGatewayForm): void {
    const uid = this.data.gateway?.uid;
    const trim = (text?: string | null) => text?.trim() ?? '';
    this.saveLoading = true;
    this.store.dispatch(
      StoreItemActions.createUpdateStoreItem({
        mutation: uid ? UPDATE_SMS_CONFIGURATION : CREATE_SMS_CONFIGURATION,
        input: {
          ...(uid ? {uid} : {}), name: trim(value.name), provider: value.provider, apiUrl: trim(value.apiUrl), senderId: trim(value.senderId),
          systemId: trim(value.systemId), serviceCode: trim(value.serviceCode), username: trim(value.username), isDefault: !!value.isDefault,
          ...(trim(value.apiKey) ? {apiKey: trim(value.apiKey)} : {}),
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
    const blank = 'Blank uses the environment value.';
    return [
      {type: FieldType.input, inputType: 'text', label: 'Name', key: 'name', validations: required, rowClass: 'col-span-12 md:col-span-6'},
      {
        type: FieldType.select, label: 'Provider', key: 'provider', validations: required, rowClass: 'col-span-12 md:col-span-6',
        options: (this.data.providers ?? []).map(p => ({value: p.key, name: p.name})),
      },
      {type: FieldType.input, inputType: 'url', label: 'API URL', key: 'apiUrl', hint: blank, rowClass: 'col-span-12'},
      {
        type: FieldType.input, inputType: 'password', label: 'API Key', key: 'apiKey', rowClass: 'col-span-12 md:col-span-6',
        hint: this.data.gateway?.hasApiKey ? 'Saved. Leave blank to keep it.' : blank,
      },
      {type: FieldType.input, inputType: 'text', label: 'Username', key: 'username', rowClass: 'col-span-12 md:col-span-6'},
      {type: FieldType.input, inputType: 'text', label: 'Sender ID', key: 'senderId', hint: blank, rowClass: 'col-span-12 md:col-span-4'},
      {type: FieldType.input, inputType: 'text', label: 'System ID', key: 'systemId', hint: blank, rowClass: 'col-span-12 md:col-span-4'},
      {type: FieldType.input, inputType: 'text', label: 'Service Code', key: 'serviceCode', hint: blank, rowClass: 'col-span-12 md:col-span-4'},
      {type: FieldType.checkbox, label: 'Use this gateway by default', key: 'isDefault', rowClass: 'col-span-12'},
      {type: FieldType.button, label: 'Save', rowClass: 'col-span-12'},
    ];
  }
}
