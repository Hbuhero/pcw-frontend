import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {FormBuilder, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {readyToSubmit, trimmed} from '../../../../shared/helpers/forms';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {NotificationService} from '../../../../services/notification.service';
import {CREATE_SMS_CONFIGURATION, UPDATE_SMS_CONFIGURATION} from '../../../../store/entities/system-configuration/messaging.graphql';
import {SmsGatewayFormData} from '../sms-gateway.model';

/** Gateway fields in the order the form shows them; the key is the backend's setting name. */
const FIELDS = [
  {key: 'api_url', field: 'apiUrl', label: 'API URL', type: 'url'},
  {key: 'api_key', field: 'apiKey', label: 'API key', type: 'password'},
  {key: 'sender_id', field: 'senderId', label: 'Sender ID', type: 'text'},
  {key: 'system_id', field: 'systemId', label: 'System ID', type: 'text'},
  {key: 'service_code', field: 'serviceCode', label: 'Service code', type: 'text'},
] as const;

/** Add or edit an SMS gateway. A blank setting falls back to the SMS_* environment value. Closes with true once saved. */
@Component({
  selector: 'pcw-sms-gateway-form',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sms-gateway-form.component.html',
})
export class SmsGatewayFormComponent implements DialogCloseGuard {
  private readonly data = inject<SmsGatewayFormData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<SmsGatewayFormComponent, boolean>);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);

  protected readonly gateway = this.data.gateway;
  protected readonly providers = this.data.providers;
  protected readonly fields = FIELDS;
  private readonly g = this.gateway;
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: [this.g?.name ?? '', AppValidators.requiredText],
    provider: [this.g?.provider ?? this.providers[0]?.key ?? '', Validators.required],
    apiUrl: [this.g?.apiUrl ?? ''],
    apiKey: [''],
    senderId: [this.g?.senderId ?? ''],
    systemId: [this.g?.systemId ?? ''],
    serviceCode: [this.g?.serviceCode ?? ''],
    username: [this.g?.username ?? ''],
    isDefault: [this.g?.isDefault ?? false],
  });
  private readonly provider = toSignal(this.form.controls.provider.valueChanges, {initialValue: this.form.controls.provider.value});
  private readonly required = computed(() => this.providers.find(p => p.key === this.provider())?.requiredSettings ?? []);
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  protected hint(key: string): string | null {
    const needed = this.required().includes(key) ? 'Needed by this provider; blank uses the environment value.' : null;
    const saved = key === 'api_key' && this.g?.hasApiKey ? 'Saved. Leave blank to keep it.' : null;
    return [needed, saved].filter(Boolean).join(' ') || null;
  }

  protected async save(formEl: HTMLElement): Promise<void> {
    if (this.saving() || !readyToSubmit(this.form, formEl)) return;
    const {apiKey, ...rest} = trimmed(this.form.getRawValue());
    this.saving.set(true); this.serverError.set(null);
    try {
      await this.api.run(this.g ? UPDATE_SMS_CONFIGURATION : CREATE_SMS_CONFIGURATION, {input: {
        ...(this.g ? {uid: this.g.uid} : {}), ...rest, ...(apiKey ? {apiKey} : {}),
      }});
      this.toast.successSnackbar('SMS gateway saved.');
      this.ref.close(true);
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }
}
