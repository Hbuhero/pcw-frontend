import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../shared/helpers/forms';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {AccessService} from '../../../../services/access.service';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {NotificationService} from '../../../../services/notification.service';
import {TEST_EMAIL_CONFIGURATION} from '../../../../store/entities/system-configuration/messaging.graphql';
import {EmailServer} from '../email-server.model';

/** Send a test email through one server; the address starts as the signed-in person's own. */
@Component({
  selector: 'pcw-test-email',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './test-email.component.html',
})
export class TestEmailComponent implements DialogCloseGuard {
  protected readonly server = inject<EmailServer>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<TestEmailComponent>);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);

  protected readonly form = new FormGroup({
    to: new FormControl(inject(AccessService).profile()?.email ?? '', {nonNullable: true, validators: [Validators.required, AppValidators.email]}),
  });
  protected readonly sending = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.sending();

  protected async send(formEl: HTMLElement): Promise<void> {
    if (this.sending() || !readyToSubmit(this.form, formEl)) return;
    this.sending.set(true); this.serverError.set(null);
    try {
      const {message} = await this.api.run(TEST_EMAIL_CONFIGURATION, {uid: this.server.uid, email: this.form.controls.to.value.trim()});
      this.toast.successSnackbar(message);
      this.ref.close();
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.sending.set(false); }
  }
}
