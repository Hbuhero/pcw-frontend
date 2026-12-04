import {Component, inject, OnInit} from '@angular/core';
import {FormGroup} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {SharedModule} from '../../../../shared/shared.module';
import {DynamicFormService} from '../../../../shared/components/dynamic-forms-components/dynamic-form.service';
import {FieldConfig, FieldType} from '../../../../shared/components/dynamic-forms-components/field.interface';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {GraphqlService} from '../../../../services/graphql.service';
import {NotificationService} from '../../../../services/notification.service';
import {TEST_SMS_CONFIGURATION} from '../../../../store/entities/sms-gateway/sms-gateway.graphql';
import {SmsGateway} from '../../../../store/entities/sms-gateway/sms-gateway.model';

/** Send a test text through one gateway. */
@Component({
  selector: 'test-sms',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './test-sms.component.html',
})
export class TestSmsComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<TestSmsComponent>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly graphqlService = inject(GraphqlService);
  private readonly notificationService = inject(NotificationService);
  private readonly gateway: SmsGateway = inject(MAT_DIALOG_DATA);

  saveLoading = false;
  form!: FormGroup;
  fields: FieldConfig[] = [
    {
      type: FieldType.input, inputType: 'tel', label: 'Phone Number', key: 'phone', placeholder: '2557XXXXXXXX', rowClass: 'col-span-12',
      validations: [
        {message: 'Field is required', validator: AppValidators.requiredText, name: 'required'},
        {message: 'Enter a valid phone number', validator: AppValidators.phone, name: 'phone'},
      ],
    },
    {type: FieldType.textarea, label: 'Message', key: 'message', hint: 'Leave blank for the standard test message.', rowClass: 'col-span-12'},
    {type: FieldType.button, label: 'Send', rowClass: 'col-span-12'},
  ];
  title = `Test ${this.gateway?.name ?? 'SMS Gateway'}`;

  ngOnInit(): void {
    this.form = this.dynamicFormService.createControl(this.fields, {phone: '', message: ''});
  }

  async submitForm(value: {phone: string; message: string}): Promise<void> {
    this.saveLoading = true;
    try {
      const response: any = await this.graphqlService.mutate({
        mutation: TEST_SMS_CONFIGURATION,
        variables: {uid: this.gateway.uid, phone: value.phone.trim(), message: value.message?.trim() || null},
      });
      const result = response?.data?.testSmsConfiguration;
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
