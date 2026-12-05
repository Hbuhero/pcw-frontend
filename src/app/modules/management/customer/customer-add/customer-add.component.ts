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
import {SAVE_CUSTOMER} from '../../../../store/entities/customer/customer.graphql';
import {Customer, CustomerInput, toCustomerInput} from '../../../../store/entities/customer/customer.model';
import {resetOnSaveFailure} from '../../../../store/entities/store-item/save-failure';

export interface CustomerAddDialogData {
  customer?: Customer;
  entity: StoreItemEntity;
}

@Component({
  selector: 'customer-add',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './customer-add.component.html',
})
export class CustomerAddComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<CustomerAddComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly data: CustomerAddDialogData = inject(MAT_DIALOG_DATA);

  saveLoading = false;
  private readonly saveFailure = resetOnSaveFailure(this.data.entity, () => (this.saveLoading = false));
  form!: FormGroup;
  fields: FieldConfig[] = this.formFields();
  title = '';

  ngOnInit(): void {
    const customer = this.data.customer;
    this.title = `${customer?.uid ? 'Edit' : 'Add'} Customer`;
    this.form = this.dynamicFormService.createControl(this.fields, {
      name: customer?.name ?? '',
      tin: customer?.tin ?? '',
      phone: customer?.phone ?? '',
      email: customer?.email ?? '',
      identificationReference: customer?.identificationReference ?? '',
      address: customer?.address ?? '',
    });
  }

  submitForm(value: CustomerInput): void {
    this.saveLoading = true;
    this.store.dispatch(
      StoreItemActions.createUpdateStoreItem({
        mutation: SAVE_CUSTOMER,
        input: toCustomerInput({...value, uid: this.data.customer?.uid}),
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
      {type: FieldType.input, inputType: 'text', label: 'Customer Name', key: 'name', validations: required, rowClass: 'col-span-12'},
      {
        type: FieldType.input,
        inputType: 'text',
        label: 'TIN',
        key: 'tin',
        hint: 'Taxpayer identification number: nine digits, e.g. 123-456-789. Shown on work reports and invoices.',
        rowClass: 'col-span-12 md:col-span-6',
      },
      {type: FieldType.input, inputType: 'tel', label: 'Phone', key: 'phone', rowClass: 'col-span-12 md:col-span-6'},
      {
        type: FieldType.input,
        inputType: 'email',
        label: 'Email',
        key: 'email',
        validations: [{message: 'Enter a valid email', validator: Validators.email, name: 'email'}],
        rowClass: 'col-span-12 md:col-span-6',
      },
      {type: FieldType.input, inputType: 'text', label: 'Reference', key: 'identificationReference', rowClass: 'col-span-12 md:col-span-6'},
      {type: FieldType.textarea, label: 'Address', key: 'address', rowClass: 'col-span-12'},
      {type: FieldType.button, label: 'Save', rowClass: 'col-span-12'},
    ];
  }
}
