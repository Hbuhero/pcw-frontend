import {Component, inject, OnInit} from '@angular/core';
import {FormGroup, Validators} from '@angular/forms';
import {MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {map} from 'rxjs/operators';
import {SharedModule} from '../../../../shared/shared.module';
import {DynamicFormService} from '../../../../shared/components/dynamic-forms-components/dynamic-form.service';
import {FieldConfig, FieldType} from '../../../../shared/components/dynamic-forms-components/field.interface';
import {GraphqlService} from '../../../../services/graphql.service';
import {NotificationService} from '../../../../services/notification.service';
import {LDAP_CONFIG_CHOICES, PULL_LDAP_USERS} from '../../../../store/entities/user/user.graphql';

/** Create accounts for directory (LDAP) users who don't have one yet. */
@Component({
  selector: 'import-users',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './import-users.component.html',
})
export class ImportUsersComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<ImportUsersComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly graphqlService = inject(GraphqlService);
  private readonly notificationService = inject(NotificationService);

  saveLoading = false;
  form!: FormGroup;
  fields: FieldConfig[] = this.formFields();
  title = 'Import From Directory';

  ngOnInit(): void {
    this.form = this.dynamicFormService.createControl(this.fields, {configUid: null});
  }

  async submitForm(value: {configUid: string}): Promise<void> {
    this.saveLoading = true;
    try {
      const response: any = await this.graphqlService.mutate({mutation: PULL_LDAP_USERS, variables: {configUid: value.configUid}});
      const result = response?.data?.pullLdapUsers;
      if (result?.status) {
        this.notificationService.successMessage(result?.message);
      } else {
        this.notificationService.errorMessage(result?.message);
      }
    } finally {
      this.saveLoading = false;
    }
  }

  closeModal(): void {
    this.dialogRef.close();
  }

  private formFields(): FieldConfig[] {
    return [
      {
        type: FieldType.select,
        label: 'Directory',
        key: 'configUid',
        options: this.graphqlService
          .queryObservable({query: LDAP_CONFIG_CHOICES, variables: {filtering: {isActive: true}}})
          .pipe(map(({data}: any) => (data?.getLdapConfigs?.dataList ?? []).map((config: any) => ({value: config.uid, name: config.name})))),
        validations: [{message: 'Choose a directory', validator: Validators.required, name: 'required'}],
        rowClass: 'col-span-12',
      },
      {type: FieldType.button, label: 'Import', rowClass: 'col-span-12'},
    ];
  }
}
