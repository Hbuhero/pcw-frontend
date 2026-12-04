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
import {SAVE_OPERATOR} from '../../../../store/entities/operator/operator.graphql';
import {Operator, OperatorInput, toOperatorInput} from '../../../../store/entities/operator/operator.model';

export interface OperatorAddDialogData {
  operator?: Operator;
  entity: StoreItemEntity;
}

@Component({
  selector: 'operator-add',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './operator-add.component.html',
})
export class OperatorAddComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<OperatorAddComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly data: OperatorAddDialogData = inject(MAT_DIALOG_DATA);

  saveLoading = false;
  form!: FormGroup;
  fields: FieldConfig[] = this.formFields();
  title = '';

  ngOnInit(): void {
    const operator = this.data.operator;
    this.title = `${operator?.uid ? 'Edit' : 'Add'} Operator`;
    this.form = this.dynamicFormService.createControl(this.fields, {
      name: operator?.name ?? '',
      phone: operator?.phone ?? '',
    });
  }

  submitForm(value: OperatorInput): void {
    this.saveLoading = true;
    this.store.dispatch(
      StoreItemActions.createUpdateStoreItem({
        mutation: SAVE_OPERATOR,
        input: toOperatorInput({...value, uid: this.data.operator?.uid} as Operator),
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
      {type: FieldType.input, inputType: 'text', label: 'Operator Name', key: 'name', validations: required, rowClass: 'col-span-12 md:col-span-6'},
      {type: FieldType.input, inputType: 'tel', label: 'Phone', key: 'phone', rowClass: 'col-span-12 md:col-span-6'},
      {type: FieldType.button, label: 'Save', rowClass: 'col-span-12'},
    ];
  }
}
