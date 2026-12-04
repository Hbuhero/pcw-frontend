import {Component, inject, OnInit} from '@angular/core';
import {FormGroup, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {SharedModule} from '../../../../shared/shared.module';
import {DynamicFormService} from '../../../../shared/components/dynamic-forms-components/dynamic-form.service';
import {FieldConfig, FieldType} from '../../../../shared/components/dynamic-forms-components/field.interface';
import {AccessService} from '../../../../services/access.service';
import {GraphqlService} from '../../../../services/graphql.service';
import {NotificationService} from '../../../../services/notification.service';
import {TEST_EMAIL_CONFIGURATION} from '../../../../store/entities/email-server/email-server.graphql';
import {EmailServer} from '../../../../store/entities/email-server/email-server.model';

/** Send a test email through one server; the address starts as the signed-in person's own. */
@Component({
  selector: 'test-email',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './test-email.component.html',
})
export class TestEmailComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<TestEmailComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly graphqlService = inject(GraphqlService);
  private readonly notificationService = inject(NotificationService);
  private readonly access = inject(AccessService);
  private readonly server: EmailServer = inject(MAT_DIALOG_DATA);

  saveLoading = false;
  form!: FormGroup;
  fields: FieldConfig[] = [
    {
      type: FieldType.input, inputType: 'email', label: 'Send To', key: 'email', rowClass: 'col-span-12',
      validations: [{message: 'Field is required', validator: Validators.required, name: 'required'}, {message: 'Enter a valid email', validator: Validators.email, name: 'email'}],
    },
    {type: FieldType.button, label: 'Send', rowClass: 'col-span-12'},
  ];
  title = `Test ${this.server?.name ?? 'Mail Server'}`;

  ngOnInit(): void {
    this.form = this.dynamicFormService.createControl(this.fields, {email: this.access.profile()?.email ?? ''});
  }

  async submitForm(value: {email: string}): Promise<void> {
    this.saveLoading = true;
    try {
      const response: any = await this.graphqlService.mutate({mutation: TEST_EMAIL_CONFIGURATION, variables: {uid: this.server.uid, email: value.email.trim()}});
      const result = response?.data?.testEmailConfiguration;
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
}
