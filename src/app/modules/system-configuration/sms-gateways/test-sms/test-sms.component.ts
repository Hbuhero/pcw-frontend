import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../shared/helpers/forms';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {NotificationService} from '../../../../services/notification.service';
import {TEST_SMS_CONFIGURATION} from '../../../../store/entities/system-configuration/messaging.graphql';
import {SmsGateway} from '../sms-gateway.model';

/** Send a test text through one gateway. */
@Component({
  selector: 'pcw-test-sms',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './test-sms.component.html',
})
export class TestSmsComponent implements DialogCloseGuard {
  protected readonly gateway = inject<SmsGateway>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<TestSmsComponent>);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    phone: ['', [AppValidators.requiredText, AppValidators.phone]],
    message: [''],
  });
  protected readonly sending = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.sending();

  protected async send(formEl: HTMLElement): Promise<void> {
    if (this.sending() || !readyToSubmit(this.form, formEl)) return;
    const {phone, message} = this.form.getRawValue();
    this.sending.set(true); this.serverError.set(null);
    try {
      const result = await this.api.run(TEST_SMS_CONFIGURATION, {uid: this.gateway.uid, phone: phone.trim(), message: message.trim() || null});
      this.toast.successSnackbar(result.message);
      this.ref.close();
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.sending.set(false); }
  }
}
