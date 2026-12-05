import {Component, inject, OnInit} from '@angular/core';
import {FormGroup, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {Store} from '@ngrx/store';
import {SharedModule} from '../../../../../shared/shared.module';
import {DynamicFormService} from '../../../../../shared/components/dynamic-forms-components/dynamic-form.service';
import {FieldConfig, FieldType} from '../../../../../shared/components/dynamic-forms-components/field.interface';
import {AppState} from '../../../../../store';
import {StoreItemActions} from '../../../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../../../store/entities/store-item/store-item.model';
import {UPDATE_WORKFLOW} from '../../../../../store/entities/workflow/workflow.graphql';
import {Workflow} from '../../../../../store/entities/workflow/workflow.model';
import {workflowKeyValidations} from '../../new-workflow/new-workflow.component';
import {resetOnSaveFailure} from '../../../../../store/entities/store-item/save-failure';

export interface EditWorkflowDetailsDialogData {
  workflow: Workflow;
  entity: StoreItemEntity;
}

/** A workflow's name, key (drafts only) and purpose; the saved workflow replaces the one in the store. */
@Component({
  selector: 'edit-workflow-details',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './edit-workflow-details.component.html',
})
export class EditWorkflowDetailsComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<EditWorkflowDetailsComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly data: EditWorkflowDetailsDialogData = inject(MAT_DIALOG_DATA);

  saveLoading = false;
  private readonly saveFailure = resetOnSaveFailure(this.data.entity, () => (this.saveLoading = false));
  form!: FormGroup;
  title = 'Edit Workflow Details';
  fields: FieldConfig[] = [
    {type: FieldType.input, inputType: 'text', label: 'Name', key: 'name', rowClass: 'col-span-12 md:col-span-6',
      validations: [{message: 'Field is required', validator: Validators.required, name: 'required'}]},
    {type: FieldType.input, inputType: 'text', label: 'Key', key: 'key', rowClass: 'col-span-12 md:col-span-6', validations: workflowKeyValidations,
      disabled: this.data.workflow.status !== 'DRAFT', hint: this.data.workflow.status !== 'DRAFT' ? 'Fixed once published.' : undefined},
    {type: FieldType.textarea, label: 'What It Is For', key: 'description', rowClass: 'col-span-12'},
    {type: FieldType.button, label: 'Save', rowClass: 'col-span-12'},
  ];

  ngOnInit(): void {
    const w = this.data.workflow;
    this.form = this.dynamicFormService.createControl(this.fields, {name: w.name, key: w.key, description: w.description ?? ''});
    if (w.status !== 'DRAFT') this.form.get('key')?.disable();
  }

  /** Reads the raw value: a published workflow's key is shown disabled but still sent. */
  submitForm(_submitted: unknown): void {
    const value = this.form.getRawValue();
    this.saveLoading = true;
    this.store.dispatch(StoreItemActions.createUpdateStoreItem({
      mutation: UPDATE_WORKFLOW,
      input: {uid: this.data.workflow.uid, name: value.name.trim(), key: value.key.trim(), description: (value.description ?? '').trim()},
      entity: this.data.entity,
      isInput: true,
    }));
  }

  closeModal(): void {
    this.dialogRef.close();
  }
}
