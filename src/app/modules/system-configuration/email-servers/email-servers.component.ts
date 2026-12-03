import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {EmptyDataComponent} from '../../../shared/components/empty-data/empty-data.component';
import {StatusChipComponent} from '../../../shared/components/status-chip/status-chip.component';
import {ApiService, errorMessage} from '../../../services/api.service';
import {DialogService} from '../../../services/dialog.service';
import {NotificationService} from '../../../services/notification.service';
import {DELETE_EMAIL_CONFIGURATION, EMAIL_CONFIGURATIONS} from '../../../store/entities/system-configuration/messaging.graphql';
import {EmailServer} from './email-server.model';
import {EmailServerFormComponent} from './email-server-form/email-server-form.component';
import {TestEmailComponent} from './test-email/test-email.component';

/** SMTP servers outgoing mail goes through. The default one is used unless a message names another. */
@Component({
  selector: 'pcw-email-servers-page',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, EmptyDataComponent, StatusChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './email-servers.component.html',
  styleUrl: './email-servers.component.scss',
})
export class EmailServersComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);
  private readonly dialog = inject(DialogService);

  protected readonly servers = signal<EmailServer[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal<string | null>(null);

  constructor() { void this.load(); }

  private async load(): Promise<void> {
    try { this.servers.set(await this.api.list<EmailServer>(EMAIL_CONFIGURATIONS)); this.error.set(null); }
    catch (e) { this.error.set(errorMessage(e)); } finally { this.loading.set(false); }
  }

  protected async open(server: EmailServer | null): Promise<void> {
    if (await this.dialog.open<boolean>({component: EmailServerFormComponent, data: server, width: '600px'})) await this.load();
  }

  protected test(server: EmailServer): void {
    this.dialog.openModal({component: TestEmailComponent, data: server, width: '440px'});
  }

  protected async remove(s: EmailServer): Promise<void> {
    if (!await this.dialog.confirmation({title: `Delete ${s.name}?`, tone: 'rose', confirmLabel: 'Delete',
      message: s.isDefault ? 'This is the default server. Mail falls back to the environment settings until you choose another.' : undefined})) return;
    this.busy.set(s.uid);
    try { const {message} = await this.api.run(DELETE_EMAIL_CONFIGURATION, {uid: s.uid}); this.toast.successSnackbar(message); await this.load(); }
    catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }
}
