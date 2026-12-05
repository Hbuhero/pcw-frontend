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
import {SAVE_EQUIPMENT} from '../../../../store/entities/equipment/equipment.graphql';
import {Equipment, EquipmentInput, toEquipmentInput} from '../../../../store/entities/equipment/equipment.model';
import {map} from 'rxjs/operators';
import {GraphqlService} from '../../../../services/graphql.service';
import {fetchCurrencies, toCurrencyOptions} from '../../../../store/entities/currency/currency.model';
import {resetOnSaveFailure} from '../../../../store/entities/store-item/save-failure';

export interface EquipmentAddDialogData {
  equipment?: Equipment;
  entity: StoreItemEntity;
}

@Component({
  selector: 'equipment-add',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './equipment-add.component.html',
})
export class EquipmentAddComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<EquipmentAddComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly data: EquipmentAddDialogData = inject(MAT_DIALOG_DATA);
  private readonly graphql = inject(GraphqlService);

  saveLoading = false;
  private readonly saveFailure = resetOnSaveFailure(this.data.entity, () => (this.saveLoading = false));
  form!: FormGroup;
  fields: FieldConfig[] = this.formFields();
  title = '';

  ngOnInit(): void {
    const equipment = this.data.equipment;
    this.title = `${equipment?.uid ? 'Edit' : 'Add'} Equipment`;
    this.form = this.dynamicFormService.createControl(this.fields, {
      code: equipment?.code ?? '',
      name: equipment?.name ?? '',
      dailyRate: equipment?.dailyRate ?? '',
      currency: equipment?.currency ?? null,
      description: equipment?.description ?? '',
    });
  }

  submitForm(value: EquipmentInput): void {
    this.saveLoading = true;
    this.store.dispatch(
      StoreItemActions.createUpdateStoreItem({
        mutation: SAVE_EQUIPMENT,
        input: toEquipmentInput({...value, uid: this.data.equipment?.uid} as Equipment),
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
      {type: FieldType.input, inputType: 'text', label: 'Equipment Code', key: 'code', validations: required, rowClass: 'col-span-12 md:col-span-6'},
      {type: FieldType.input, inputType: 'text', label: 'Equipment Name', key: 'name', validations: required, rowClass: 'col-span-12 md:col-span-6'},
      {
        type: FieldType.input,
        inputType: 'text',
        label: 'Daily Rate',
        key: 'dailyRate',
        hint: 'Exact amount, up to two decimal places.',
        validations: [
          ...required,
          {message: 'Use a number with up to two decimal places', validator: Validators.pattern(/^\d[\d,]*(\.\d{1,2})?$/), name: 'pattern'},
        ],
        rowClass: 'col-span-12 md:col-span-6',
      },
      {
        type: FieldType.select,
        label: 'Currency',
        key: 'currency',
        options: fetchCurrencies(this.graphql).pipe(map((currencies) => toCurrencyOptions(currencies, this.data.equipment?.currency))),
        validations: required,
        rowClass: 'col-span-12 md:col-span-6',
      },
      {type: FieldType.textarea, label: 'Description', key: 'description', rowClass: 'col-span-12'},
      {type: FieldType.button, label: 'Save', rowClass: 'col-span-12'},
    ];
  }
}
