import {Component, inject, OnInit} from '@angular/core';
import {FormGroup} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {Store} from '@ngrx/store';
import {SharedModule} from '../../../../../shared/shared.module';
import {DynamicFormService} from '../../../../../shared/components/dynamic-forms-components/dynamic-form.service';
import {FieldConfig} from '../../../../../shared/components/dynamic-forms-components/field.interface';
import {AppState} from '../../../../../store';
import {StoreItemActions} from '../../../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../../../store/entities/store-item/store-item.model';
import {UPDATE_USER} from '../../../../../store/entities/user/user.graphql';
import {PersonDetails, personDetailsFields, toPersonDetails, UserDetail} from '../../../../../store/entities/user/user.model';
import {resetOnSaveFailure} from '../../../../../store/entities/store-item/save-failure';

export interface EditUserDialogData {
  user: UserDetail;
  entity: StoreItemEntity;
}

/** An administrator edits a person's details; the saved record replaces the one in the store. */
@Component({
  selector: 'edit-user',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './edit-user.component.html',
})
export class EditUserComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<EditUserComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly data: EditUserDialogData = inject(MAT_DIALOG_DATA);

  saveLoading = false;
  private readonly saveFailure = resetOnSaveFailure(this.data.entity, () => (this.saveLoading = false));
  form!: FormGroup;
  fields: FieldConfig[] = personDetailsFields();
  title = 'Edit Details';

  ngOnInit(): void {
    const user = this.data.user;
    this.form = this.dynamicFormService.createControl(this.fields, {
      firstName: user?.firstName ?? '', middleName: user?.middleName ?? '', lastName: user?.lastName ?? '',
      phone: user?.phone ?? '', gender: user?.gender ?? null, dateOfBirth: user?.dateOfBirth ?? null,
    });
  }

  submitForm(value: PersonDetails): void {
    this.saveLoading = true;
    this.store.dispatch(
      StoreItemActions.createUpdateStoreItem({
        mutation: UPDATE_USER,
        input: {uid: this.data.user.uid, ...toPersonDetails(value)},
        entity: this.data.entity,
        isInput: true,
      }),
    );
  }

  closeModal(): void {
    this.dialogRef.close();
  }
}
