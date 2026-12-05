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
import {SAVE_CURRENCY} from '../../../../store/entities/currency/currency.graphql';
import {Currency, CurrencyInput, toCurrencyInput} from '../../../../store/entities/currency/currency.model';
import {resetOnSaveFailure} from '../../../../store/entities/store-item/save-failure';

export interface CurrencyAddDialogData {
  currency?: Currency;
  entity: StoreItemEntity;
}

@Component({
  selector: 'currency-add',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './currency-add.component.html',
})
export class CurrencyAddComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<CurrencyAddComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly data: CurrencyAddDialogData = inject(MAT_DIALOG_DATA);

  saveLoading = false;
  private readonly saveFailure = resetOnSaveFailure(this.data.entity, () => (this.saveLoading = false));
  form!: FormGroup;
  fields: FieldConfig[] = this.formFields();
  title = '';

  ngOnInit(): void {
    const currency = this.data.currency;
    this.title = `${currency?.uid ? 'Edit' : 'Add'} Currency`;
    this.form = this.dynamicFormService.createControl(this.fields, {
      code: currency?.code ?? '',
      name: currency?.name ?? '',
      symbol: currency?.symbol ?? '',
      decimalPlaces: currency?.decimalPlaces ?? 2,
    });
  }

  submitForm(value: CurrencyInput): void {
    this.saveLoading = true;
    this.store.dispatch(
      StoreItemActions.createUpdateStoreItem({
        mutation: SAVE_CURRENCY,
        input: toCurrencyInput({...value, uid: this.data.currency?.uid} as Currency),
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
      {
        type: FieldType.input,
        inputType: 'text',
        label: 'ISO Code',
        key: 'code',
        hint: 'Three letters, for example TZS. Code and precision cannot change once referenced.',
        validations: [...required, {message: 'Use three letters', validator: Validators.pattern(/^[A-Za-z]{3}$/), name: 'pattern'}],
        rowClass: 'col-span-12 md:col-span-6',
      },
      {type: FieldType.input, inputType: 'text', label: 'Currency Name', key: 'name', validations: required, rowClass: 'col-span-12 md:col-span-6'},
      {type: FieldType.input, inputType: 'text', label: 'Symbol', key: 'symbol', hint: 'Up to eight characters.', rowClass: 'col-span-12 md:col-span-6'},
      {
        type: FieldType.select,
        label: 'Decimal Places',
        key: 'decimalPlaces',
        options: [{value: 0, name: '0'}, {value: 1, name: '1'}, {value: 2, name: '2'}],
        validations: required,
        rowClass: 'col-span-12 md:col-span-6',
      },
      {type: FieldType.button, label: 'Save', rowClass: 'col-span-12'},
    ];
  }
}
