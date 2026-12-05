import { Component, inject, OnInit } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { Store } from '@ngrx/store';
import { SharedModule } from '../../../../shared/shared.module';
import { DynamicFormService } from '../../../../shared/components/dynamic-forms-components/dynamic-form.service';
import { FieldConfig, FieldType } from '../../../../shared/components/dynamic-forms-components/field.interface';
import { AccessService } from '../../../../services/access.service';
import { AppState } from '../../../../store';
import { StoreItemActions } from '../../../../store/entities/store-item/store-item.actions';
import { StoreItemEntity } from '../../../../store/entities/store-item/store-item.model';
import { EQUIPMENT_CHOICE_PAGE } from '../../../../store/entities/equipment/equipment.graphql';
import { SAVE_OPERATOR } from '../../../../store/entities/operator/operator.graphql';
import { Operator, OperatorEquipment, OperatorInput, toOperatorInput } from '../../../../store/entities/operator/operator.model';
import { PERSON_NAME_VALIDATOR, REQUIRED_VALIDATOR } from '../../../../shared/components/dynamic-forms-components/custom-validators';
import {resetOnSaveFailure} from '../../../../store/entities/store-item/save-failure';

export interface OperatorAddDialogData {
  operator?: Operator;
  entity: StoreItemEntity;
}

type OperatorFormValue = Omit<OperatorInput, 'uid' | 'active'>;

/** "EX-01 — Excavator", marked when the machine has since been deactivated. */
const equipmentLabel = (equipment: Pick<OperatorEquipment, 'code' | 'name' | 'active'>) =>
  `${equipment.code} — ${equipment.name}${equipment.active === false ? ' (inactive)' : ''}`;

@Component({
  selector: 'operator-add',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './operator-add.component.html',
})
export class OperatorAddComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<OperatorAddComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly access = inject(AccessService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly data: OperatorAddDialogData = inject(MAT_DIALOG_DATA);

  // Without equipment read access the picker would be empty and saving would clear the operator's
  // equipment, so the field is left out and equipmentUids is not sent (the backend keeps the set).
  private readonly canPickEquipment = this.access.can('can_view_equipments');

  saveLoading = false;
  private readonly saveFailure = resetOnSaveFailure(this.data.entity, () => (this.saveLoading = false));
  form!: FormGroup;
  fields: FieldConfig[] = this.formFields();
  title = '';

  ngOnInit(): void {
    const operator = this.data.operator;
    this.title = `${operator?.uid ? 'Edit' : 'Add'} Operator`;
    this.form = this.dynamicFormService.createControl(this.fields, {
      name: operator?.name ?? '',
      phone: operator?.phone,
      dateOfBirth: operator?.dateOfBirth ?? null,
      licenceNumber: operator?.licenceNumber ?? '',
      nextOfKinName: operator?.nextOfKinName ?? '',
      nextOfKinPhone: operator?.nextOfKinPhone,
      ...(this.canPickEquipment ? { equipmentUids: (operator?.equipments ?? []).map((equipment) => equipment.uid) } : {}),
    });
  }

  submitForm(value?: OperatorFormValue): void {
    if (!value) return; // the dynamic form emits undefined when it is invalid; it has marked the errors
    this.saveLoading = true;
    const { equipmentUids, ...details } = value;
    this.store.dispatch(
      StoreItemActions.createUpdateStoreItem({
        mutation: SAVE_OPERATOR,
        input: toOperatorInput(
          { ...details, uid: this.data.operator?.uid } as Operator,
          this.canPickEquipment ? { equipmentUids: equipmentUids ?? [] } : {},
        ),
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
      { type: FieldType.input, inputType: 'text', label: 'Operator Name', key: 'name', validations: [REQUIRED_VALIDATOR, PERSON_NAME_VALIDATOR], rowClass: half },
      { type: FieldType.input, inputPrefix: '+255', inputType: 'tel',  mask: '000000000', label: 'Phone', key: 'phone', validations: [REQUIRED_VALIDATOR], rowClass: half },
      { type: FieldType.date, label: 'Date of Birth', key: 'dateOfBirth', maxDate: new Date(), validations: [REQUIRED_VALIDATOR], rowClass: half },
      { type: FieldType.input, inputType: 'text', label: 'Licence Number', key: 'licenceNumber', validations: [REQUIRED_VALIDATOR], rowClass: half },
      { type: FieldType.input, inputType: 'text', label: 'Next of Kin Name', key: 'nextOfKinName', validations: [REQUIRED_VALIDATOR, PERSON_NAME_VALIDATOR], rowClass: half },
      { type: FieldType.input, inputType: 'tel', inputPrefix: '+255', mask: '000000000', label: 'Next of Kin Phone', key: 'nextOfKinPhone', validations: [REQUIRED_VALIDATOR], rowClass: half },
      ...(this.canPickEquipment
        ? [{
          // Pages active equipment from the server and searches it; the operator's current machines
          // (deactivated ones too, which the list no longer returns) are pinned so an edit keeps them.
          type: FieldType.paginatedselect,
          label: 'Equipment They Can Operate',
          key: 'equipmentUids',
          multiple: true,
          query: EQUIPMENT_CHOICE_PAGE,
          pageSize: 10,
          sortField: 'code',
          optionValue: 'uid',
          mapFunction: (equipment: OperatorEquipment) => ({ ...equipment, name: equipmentLabel(equipment) }),
          initialOptions: this.data.operator?.equipments ?? [],
          dynamicPipes: [],
          rowClass: 'col-span-12',
        } as FieldConfig]
        : []),
      { type: FieldType.button, label: 'Save', rowClass: 'col-span-12' },
    ];
  }
}
