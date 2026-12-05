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
import {SAVE_ATTACHMENT_DEFINITION} from '../../../../store/entities/attachment-rule/attachment-rule.graphql';
import {AttachmentRule, FILE_KIND_OPTIONS, FileExtension, FileKind} from '../../../../store/entities/attachment-rule/attachment-rule.model';
import {resetOnSaveFailure} from '../../../../store/entities/store-item/save-failure';

export interface AttachmentRuleAddDialogData {
  rule?: AttachmentRule;
  extensions: FileExtension[];
  entity: StoreItemEntity;
}

interface AttachmentRuleForm {
  nameEn: string; nameSw: string; descriptionEn: string; descriptionSw: string;
  kind: FileKind; allowedExtensions: string[]; maxSizeMb: number | null; isActive: boolean;
}

/** Add or edit a document type and the files it accepts. */
@Component({
  selector: 'attachment-rule-add',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './attachment-rule-add.component.html',
})
export class AttachmentRuleAddComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<AttachmentRuleAddComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly data: AttachmentRuleAddDialogData = inject(MAT_DIALOG_DATA);

  saveLoading = false;
  private readonly saveFailure = resetOnSaveFailure(this.data.entity, () => (this.saveLoading = false));
  form!: FormGroup;
  fields: FieldConfig[] = this.formFields();
  title = '';

  ngOnInit(): void {
    const rule = this.data.rule;
    this.title = `${rule?.uid ? 'Edit' : 'Add'} Document Type`;
    this.form = this.dynamicFormService.createControl(this.fields, {
      nameEn: rule?.name?.en ?? '', nameSw: rule?.name?.sw ?? '', descriptionEn: rule?.description?.en ?? '', descriptionSw: rule?.description?.sw ?? '',
      kind: rule?.kind ?? 'Document', allowedExtensions: [...(rule?.allowedExtensions ?? [])], maxSizeMb: rule?.maxSizeMb ?? null, isActive: rule?.isActive ?? true,
    });
  }

  submitForm(value: AttachmentRuleForm): void {
    const uid = this.data.rule?.uid;
    this.saveLoading = true;
    this.store.dispatch(
      StoreItemActions.createUpdateStoreItem({
        mutation: SAVE_ATTACHMENT_DEFINITION,
        input: {
          ...(uid ? {uid} : {}),
          name: {en: value.nameEn.trim(), sw: (value.nameSw ?? '').trim()},
          description: {en: (value.descriptionEn ?? '').trim(), sw: (value.descriptionSw ?? '').trim()},
          // a type of the other kind would be rejected by the backend
          kind: value.kind, allowedExtensions: (value.allowedExtensions ?? []).filter(e => this.extensionsOf(value.kind).includes(e)), maxSizeMb: value.maxSizeMb ? Number(value.maxSizeMb) : 0, isActive: !!value.isActive,
        },
        entity: this.data.entity,
        isInput: true,
      }),
    );
  }

  closeModal(): void {
    this.dialogRef.close();
  }

  private extensionsOf(kind: FileKind): string[] {
    return (this.data.extensions ?? []).filter(e => e.kind === kind).map(e => e.extension);
  }

  private formFields(): FieldConfig[] {
    const required = [{message: 'Field is required', validator: Validators.required, name: 'required'}];
    const max600 = [{message: 'Up to 600 characters', validator: Validators.maxLength(600), name: 'maxlength'}];
    return [
      {type: FieldType.input, inputType: 'text', label: 'Name (English)', key: 'nameEn', validations: required, rowClass: 'col-span-12 md:col-span-6'},
      {type: FieldType.input, inputType: 'text', label: 'Name (Swahili)', key: 'nameSw', rowClass: 'col-span-12 md:col-span-6'},
      {type: FieldType.textarea, label: 'Description (English)', key: 'descriptionEn', validations: max600, rowClass: 'col-span-12 md:col-span-6'},
      {type: FieldType.textarea, label: 'Description (Swahili)', key: 'descriptionSw', validations: max600, rowClass: 'col-span-12 md:col-span-6'},
      {type: FieldType.select, label: 'Kind', key: 'kind', options: FILE_KIND_OPTIONS, validations: required, rowClass: 'col-span-12 md:col-span-6'},
      {
        type: FieldType.input, inputType: 'number', label: 'Largest File (MB)', key: 'maxSizeMb', hint: 'Blank uses the system limit.', rowClass: 'col-span-12 md:col-span-6',
        validations: [{message: 'At least 1 MB', validator: Validators.min(1), name: 'min'}],
      },
      {
        type: FieldType.select, label: 'File Types', key: 'allowedExtensions', multiple: true, hint: 'Only types of the kind above are kept. None picked accepts any type of that kind.', rowClass: 'col-span-12',
        options: (this.data.extensions ?? []).map(e => ({value: e.extension, name: `${e.label || e.extension} (${e.kind})`})),
      },
      {type: FieldType.checkbox, label: 'In use', key: 'isActive', rowClass: 'col-span-12'},
      {type: FieldType.button, label: 'Save', rowClass: 'col-span-12'},
    ];
  }
}
