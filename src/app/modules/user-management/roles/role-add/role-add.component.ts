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
import {CREATE_ROLE} from '../../../../store/entities/role/role.graphql';
import {resetOnSaveFailure} from '../../../../store/entities/store-item/save-failure';

export interface RoleAddDialogData {
  entity: StoreItemEntity;
}

/** Name a new role; its permissions are chosen on the role's own page. */
@Component({
  selector: 'role-add',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './role-add.component.html',
})
export class RoleAddComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<RoleAddComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly data: RoleAddDialogData = inject(MAT_DIALOG_DATA);

  saveLoading = false;
  private readonly saveFailure = resetOnSaveFailure(this.data.entity, () => (this.saveLoading = false));
  form!: FormGroup;
  fields: FieldConfig[] = this.formFields();
  title = 'New Role';

  ngOnInit(): void {
    this.form = this.dynamicFormService.createControl(this.fields, {name: '', description: ''});
  }

  submitForm(value: {name: string; description: string}): void {
    this.saveLoading = true;
    this.store.dispatch(
      StoreItemActions.createUpdateStoreItem({
        mutation: CREATE_ROLE,
        input: {name: value.name?.trim(), description: value.description?.trim() ?? ''},
        entity: this.data.entity,
        isInput: true,
      }),
    );
  }

  closeModal(): void {
    this.dialogRef.close();
  }

  private formFields(): FieldConfig[] {
    return [
      {
        type: FieldType.input, inputType: 'text', label: 'Name', key: 'name', rowClass: 'col-span-12',
        validations: [
          {message: 'Field is required', validator: Validators.required, name: 'required'},
          {message: 'Use at most 100 characters', validator: Validators.maxLength(100), name: 'maxlength'},
        ],
      },
      {
        type: FieldType.textarea, label: 'What It Is For', key: 'description', rowClass: 'col-span-12',
        validations: [{message: 'Use at most 500 characters', validator: Validators.maxLength(500), name: 'maxlength'}],
      },
      {type: FieldType.button, label: 'Create Role', rowClass: 'col-span-12'},
    ];
  }
}
