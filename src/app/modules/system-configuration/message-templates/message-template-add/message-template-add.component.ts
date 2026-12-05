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
import {CREATE_NOTIFICATION_TEMPLATE, UPDATE_NOTIFICATION_TEMPLATE} from '../../../../store/entities/message-template/message-template.graphql';
import {Channel, CHANNEL_OPTIONS, MessageCategory, MessageTemplate} from '../../../../store/entities/message-template/message-template.model';
import {resetOnSaveFailure} from '../../../../store/entities/store-item/save-failure';

export interface MessageTemplateAddDialogData {
  template?: MessageTemplate;
  categories: MessageCategory[];
  entity: StoreItemEntity;
}

interface MessageTemplateForm { name: string; category: string; channel: Channel; subject: string; body: string; isActive: boolean; }

/** Add or edit a message template; a text message has no subject. */
@Component({
  selector: 'message-template-add',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './message-template-add.component.html',
})
export class MessageTemplateAddComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<MessageTemplateAddComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly data: MessageTemplateAddDialogData = inject(MAT_DIALOG_DATA);

  saveLoading = false;
  private readonly saveFailure = resetOnSaveFailure(this.data.entity, () => (this.saveLoading = false));
  form!: FormGroup;
  fields: FieldConfig[] = this.formFields();
  title = '';

  ngOnInit(): void {
    const template = this.data.template;
    this.title = `${template?.uid ? 'Edit' : 'Add'} Template`;
    this.form = this.dynamicFormService.createControl(this.fields, {
      name: template?.name ?? '', category: template?.category ?? null, channel: template?.channel ?? 'EMAIL',
      subject: template?.subject ?? '', body: template?.body ?? '', isActive: template?.isActive ?? true,
    });
  }

  submitForm(value: MessageTemplateForm): void {
    const uid = this.data.template?.uid;
    this.saveLoading = true;
    this.store.dispatch(
      StoreItemActions.createUpdateStoreItem({
        mutation: uid ? UPDATE_NOTIFICATION_TEMPLATE : CREATE_NOTIFICATION_TEMPLATE,
        input: {
          ...(uid ? {uid} : {}), name: value.name.trim(), category: value.category, channel: value.channel,
          subject: value.channel === 'SMS' ? '' : (value.subject ?? '').trim(), body: value.body, isActive: !!value.isActive,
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
      {
        type: FieldType.select, label: 'Kind Of Message', key: 'category', validations: required, rowClass: 'col-span-12 md:col-span-6',
        options: (this.data.categories ?? []).map(c => ({value: c.code, name: c.name})),
      },
      {type: FieldType.select, label: 'Channel', key: 'channel', options: CHANNEL_OPTIONS, validations: required, rowClass: 'col-span-12 md:col-span-6'},
      {type: FieldType.input, inputType: 'text', label: 'Subject', key: 'subject', hint: 'Emails and in-app messages only; a text message has none.', rowClass: 'col-span-12'},
      {type: FieldType.textarea, label: 'Message', key: 'body', validations: required, hint: 'A text message is 160 characters.', rowClass: 'col-span-12'},
      {type: FieldType.checkbox, label: 'In use (when off, the built-in wording is used)', key: 'isActive', rowClass: 'col-span-12'},
      {type: FieldType.button, label: 'Save', rowClass: 'col-span-12'},
    ];
  }
}
