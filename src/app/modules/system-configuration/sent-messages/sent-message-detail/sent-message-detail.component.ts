import {Component, inject} from '@angular/core';
import {MatDialogModule, MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {SharedModule} from '../../../../shared/shared.module';
import {dateTime} from '../../../../shared/helpers/format';
import {GraphqlService} from '../../../../services/graphql.service';
import {NotificationService} from '../../../../services/notification.service';
import {RESEND_NOTIFICATION} from '../../../../store/entities/sent-message/sent-message.graphql';
import {address, outcome, SentMessage} from '../../../../store/entities/sent-message/sent-message.model';
import {channelLabel} from '../../../../store/entities/message-template/message-template.model';

/** One sent message: to whom, how, the wording (unless redacted), and Send again. */
@Component({
  selector: 'sent-message-detail',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './sent-message-detail.component.html',
  styleUrl: './sent-message-detail.component.scss',
})
export class SentMessageDetailComponent {
  private readonly dialogRef = inject(MatDialogRef<SentMessageDetailComponent>);
  private readonly graphqlService = inject(GraphqlService);
  private readonly notificationService = inject(NotificationService);

  readonly m: SentMessage = inject(MAT_DIALOG_DATA);
  readonly resendPermission = ['can_resend_notification'];
  readonly canResend = this.m.status !== 'PENDING' && !this.m.isRedacted;
  readonly dateTime = dateTime;
  readonly address = address(this.m);
  readonly channel = channelLabel(this.m.channel);
  readonly outcome = outcome(this.m);
  resending = false;

  async resend(): Promise<void> {
    this.resending = true;
    try {
      const response: any = await this.graphqlService.mutate({mutation: RESEND_NOTIFICATION, variables: {uid: this.m.uid}});
      const result = response?.data?.resendNotification;
      if (result?.status) {
        this.notificationService.successMessage(result?.message);
      } else {
        this.notificationService.errorMessage(result?.message);
      }
    } finally {
      this.resending = false;
    }
  }

  closeModal(): void {
    this.dialogRef.close();
  }
}
