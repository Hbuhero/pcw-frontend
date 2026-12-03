import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {EmptyDataComponent} from '../../../shared/components/empty-data/empty-data.component';
import {StatusChipComponent} from '../../../shared/components/status-chip/status-chip.component';
import {ApiService, errorMessage} from '../../../services/api.service';
import {DialogService} from '../../../services/dialog.service';
import {NotificationService} from '../../../services/notification.service';
import {DELETE_SMS_CONFIGURATION, SMS_CONFIGURATIONS, SMS_PROVIDERS} from '../../../store/entities/system-configuration/messaging.graphql';
import {SmsGateway, SmsGatewayFormData, SmsProvider} from './sms-gateway.model';
import {SmsGatewayFormComponent} from './sms-gateway-form/sms-gateway-form.component';
import {TestSmsComponent} from './test-sms/test-sms.component';

/** SMS gateways. A blank gateway setting falls back to the SMS_* environment value. */
@Component({
  selector: 'pcw-sms-gateways-page',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, EmptyDataComponent, StatusChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sms-gateways.component.html',
  styleUrl: './sms-gateways.component.scss',
})
export class SmsGatewaysComponent {
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);
  private readonly dialog = inject(DialogService);

  protected readonly gateways = signal<SmsGateway[]>([]);
  protected readonly providers = signal<SmsProvider[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busy = signal<string | null>(null);

  constructor() { void this.load(); }

  private async load(): Promise<void> {
    try {
      const [gateways, providers] = await Promise.all([this.api.list<SmsGateway>(SMS_CONFIGURATIONS), this.api.list<SmsProvider>(SMS_PROVIDERS)]);
      this.gateways.set(gateways); this.providers.set(providers); this.error.set(null);
    } catch (e) { this.error.set(errorMessage(e)); } finally { this.loading.set(false); }
  }

  protected providerName(key: string): string { return this.providers().find(p => p.key === key)?.name ?? key; }

  protected async open(gateway: SmsGateway | null): Promise<void> {
    const saved = await this.dialog.open<boolean, SmsGatewayFormData>({
      component: SmsGatewayFormComponent, data: {gateway, providers: this.providers()}, width: '600px',
    });
    if (saved) await this.load();
  }

  protected test(gateway: SmsGateway): void {
    this.dialog.openModal({component: TestSmsComponent, data: gateway, width: '440px'});
  }

  protected async remove(g: SmsGateway): Promise<void> {
    if (!await this.dialog.confirmation({title: `Delete ${g.name}?`, tone: 'rose', confirmLabel: 'Delete'})) return;
    this.busy.set(g.uid);
    try { const {message} = await this.api.run(DELETE_SMS_CONFIGURATION, {uid: g.uid}); this.toast.successSnackbar(message); await this.load(); }
    catch (e) { this.toast.errorSnackbar(errorMessage(e)); } finally { this.busy.set(null); }
  }
}
