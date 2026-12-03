import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {MatIconModule} from '@angular/material/icon';
import {ModalHeaderComponent} from '../../../../shared/components/modal-header/modal-header.component';
import {dateTime} from '../../../../shared/helpers/format';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {NotificationService} from '../../../../services/notification.service';
import {RESEND_NOTIFICATION} from '../../../../store/entities/system-configuration/messaging.graphql';
import {address, channelLabel, outcome, SentMessageDetailData} from '../sent-message.model';

/** One sent message in a side sheet: to whom, how, the wording (unless redacted), and Send again. Closes with true after a resend. */
@Component({
  selector: 'pcw-sent-message-detail',
  standalone: true,
  imports: [MatButtonModule, MatDialogModule, MatIconModule, ModalHeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sent-message-detail.component.html',
  styleUrl: './sent-message-detail.component.scss',
})
export class SentMessageDetailComponent implements DialogCloseGuard {
  private readonly data = inject<SentMessageDetailData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<SentMessageDetailComponent, boolean>);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);

  protected readonly m = this.data.message;
  protected readonly canResend = this.data.canResend && this.m.status !== 'PENDING' && !this.m.isRedacted;
  protected readonly dateTime = dateTime;
  protected readonly address = address(this.m);
  protected readonly channel = channelLabel(this.m.channel);
  protected readonly outcome = outcome(this.m);
  protected readonly resending = signal(false);

  canClose = (): boolean => !this.resending();

  protected async resend(): Promise<void> {
    if (this.resending()) return;
    this.resending.set(true);
    try {
      const {message} = await this.api.run(RESEND_NOTIFICATION, {uid: this.m.uid});
      this.toast.successSnackbar(message);
      this.ref.close(true);
    } catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.resending.set(false); }
  }
}
