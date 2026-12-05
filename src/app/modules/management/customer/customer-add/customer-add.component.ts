import {Component, inject, OnInit} from '@angular/core';
import {FormGroup} from '@angular/forms';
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
import {
  EMAIL_VALIDATOR,
  PERSON_NAME_VALIDATOR,
  PREFIX_TZ_NUMBER_VALIDATOR,
  REQUIRED_VALIDATOR,
  TIN_NUMBER_VALIDATOR,
  VRN_NUMBER_VALIDATOR,
} from '../../../../shared/components/dynamic-forms-components/custom-validators';

/** The phone inputs hold the nine digits after the fixed +255 prefix; the backend adds it back. */
const localPhone = (phone?: string) => (phone ?? '').replace(/^\+255/, '');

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
      phone: localPhone(customer?.phone),
      representativeName: customer?.representativeName ?? '',
      representativePhone: localPhone(customer?.representativePhone),
      tin: customer?.tin ?? '',
      vrn: customer?.vrn ?? '',
      email: customer?.email ?? '',
      address: customer?.address ?? '',
    });
  }

  submitForm(value?: CustomerInput): void {
    if (!value) return; // the dynamic form emits undefined when it is invalid; it has marked the errors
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
    const half = 'col-span-12 md:col-span-6';
    return [
      {type: FieldType.input, inputType: 'text', label: 'Customer Name', key: 'name', validations: [REQUIRED_VALIDATOR], rowClass: 'col-span-12'},
      {type: FieldType.input, inputType: 'tel', inputPrefix: '+255', mask: '000000000', label: 'Phone', key: 'phone', validations: [REQUIRED_VALIDATOR, PREFIX_TZ_NUMBER_VALIDATOR], rowClass: half},
      {type: FieldType.input, inputType: 'email', label: 'Email', key: 'email', validations: [EMAIL_VALIDATOR], rowClass: half},
      {type: FieldType.input, inputType: 'text', label: 'Representative Name', key: 'representativeName', validations: [REQUIRED_VALIDATOR, PERSON_NAME_VALIDATOR], rowClass: half},
      {type: FieldType.input, inputType: 'tel', inputPrefix: '+255', mask: '000000000', label: 'Representative Phone', key: 'representativePhone', validations: [REQUIRED_VALIDATOR, PREFIX_TZ_NUMBER_VALIDATOR], rowClass: half},
      {
        type: FieldType.input,
        inputType: 'text',
        label: 'TIN',
        key: 'tin',
        mask: '000-000-000', // type the nine digits; the hyphens are placed and kept in the value
        dropSpecialCharacters: false,
        showInputMask: true,
        hint: 'Optional taxpayer identification number, e.g. 123-456-789. Shown on work reports and invoices.',
        validations: [TIN_NUMBER_VALIDATOR],
        rowClass: half,
      },
      {
        type: FieldType.input,
        inputType: 'text',
        label: 'VRN',
        key: 'vrn',
        mask: '00-000000-S',
        dropSpecialCharacters: false,
        showInputMask: true,
        uppercase: true,
        hint: 'Optional VAT registration number, e.g. 40-012345-A.',
        validations: [VRN_NUMBER_VALIDATOR],
        rowClass: half,
      },
      {type: FieldType.textarea, label: 'Address', key: 'address', rowClass: 'col-span-12'},
      {type: FieldType.button, label: 'Save', rowClass: 'col-span-12'},
    ];
  }
}
