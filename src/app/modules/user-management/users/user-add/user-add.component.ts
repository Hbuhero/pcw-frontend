import {Component, inject, OnInit} from '@angular/core';
import {FormGroup, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {Store} from '@ngrx/store';
import {map} from 'rxjs/operators';
import {SharedModule} from '../../../../shared/shared.module';
import {DynamicFormService} from '../../../../shared/components/dynamic-forms-components/dynamic-form.service';
import {FieldConfig, FieldType} from '../../../../shared/components/dynamic-forms-components/field.interface';
import {GraphqlService} from '../../../../services/graphql.service';
import {AppState} from '../../../../store';
import {StoreItemActions} from '../../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../../store/entities/store-item/store-item.model';
import {CREATE_USER} from '../../../../store/entities/user/user.graphql';
import {CreateUserInput} from '../../../../store/entities/user/user.model';
import {fetchRoles, toRoleOptions} from '../../../../store/entities/role/role.model';
import {resetOnSaveFailure} from '../../../../store/entities/store-item/save-failure';

export interface UserAddDialogData {
  entity: StoreItemEntity;
}

/** Invite a person: they get an email with a link to choose their password. */
@Component({
  selector: 'user-add',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './user-add.component.html',
})
export class UserAddComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<UserAddComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly graphql = inject(GraphqlService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly data: UserAddDialogData = inject(MAT_DIALOG_DATA);

  saveLoading = false;
  private readonly saveFailure = resetOnSaveFailure(this.data.entity, () => (this.saveLoading = false));
  form!: FormGroup;
  fields: FieldConfig[] = this.formFields();
  title = 'Invite User';

  ngOnInit(): void {
    this.form = this.dynamicFormService.createControl(this.fields, {
      firstName: '', middleName: '', lastName: '', email: '', phone: '', roleUids: [], sendInvitation: true,
    });
  }

  submitForm(value: CreateUserInput): void {
    this.saveLoading = true;
    const trim = (text?: string | null) => text?.trim() ?? '';
    this.store.dispatch(
      StoreItemActions.createUpdateStoreItem({
        mutation: CREATE_USER,
        input: {
          firstName: trim(value.firstName),
          middleName: trim(value.middleName) || null,
          lastName: trim(value.lastName),
          email: trim(value.email),
          phone: trim(value.phone) || null,
          roleUids: value.roleUids ?? [],
          sendInvitation: !!value.sendInvitation,
        } as CreateUserInput,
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
      {type: FieldType.input, inputType: 'text', label: 'First Name', key: 'firstName', validations: required, rowClass: 'col-span-12 md:col-span-6'},
      {type: FieldType.input, inputType: 'text', label: 'Last Name', key: 'lastName', validations: required, rowClass: 'col-span-12 md:col-span-6'},
      {type: FieldType.input, inputType: 'text', label: 'Middle Name', key: 'middleName', rowClass: 'col-span-12'},
      {
        type: FieldType.input,
        inputType: 'email',
        label: 'Official Email',
        key: 'email',
        validations: [...required, {message: 'Enter a valid email', validator: Validators.email, name: 'email'}],
        rowClass: 'col-span-12 md:col-span-6',
      },
      {type: FieldType.input, inputType: 'tel', label: 'Phone', key: 'phone', rowClass: 'col-span-12 md:col-span-6'},
      {
        type: FieldType.select,
        label: 'Roles',
        key: 'roleUids',
        multiple: true,
        options: fetchRoles(this.graphql).pipe(map(toRoleOptions)),
        rowClass: 'col-span-12',
      },
      {type: FieldType.checkbox, label: 'Email the invitation now', key: 'sendInvitation', rowClass: 'col-span-12'},
      {type: FieldType.button, label: 'Invite', rowClass: 'col-span-12'},
    ];
  }
}
