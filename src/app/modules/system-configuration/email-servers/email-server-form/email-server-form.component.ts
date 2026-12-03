import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {FormBuilder, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../shared/helpers/forms';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {numberValidator} from '../../../../shared/validators/number.validator';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {NotificationService} from '../../../../services/notification.service';
import {CREATE_EMAIL_CONFIGURATION, UPDATE_EMAIL_CONFIGURATION} from '../../../../store/entities/system-configuration/messaging.graphql';
import {EmailServer} from '../email-server.model';

type Security = 'tls' | 'ssl' | 'none';

/** Add or edit an SMTP server (data: the server, or null to add). Closes with true once saved. */
@Component({
  selector: 'pcw-email-server-form',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './email-server-form.component.html',
})
export class EmailServerFormComponent implements DialogCloseGuard {
  protected readonly server = inject<EmailServer | null>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<EmailServerFormComponent, boolean>);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);

  protected readonly securityOptions: Array<{value: Security; label: string}> = [
    {value: 'tls', label: 'TLS (port 587)'}, {value: 'ssl', label: 'SSL (port 465)'}, {value: 'none', label: 'None'},
  ];
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: [this.server?.name ?? '', AppValidators.requiredText],
    host: [this.server?.host ?? '', AppValidators.requiredText],
    port: [String(this.server?.port ?? 587), [Validators.required, numberValidator({integer: true, min: 1, max: 65535})]],
    security: [(this.server ? (this.server.useSsl ? 'ssl' : this.server.useTls ? 'tls' : 'none') : 'tls') as Security],
    verifyTls: [this.server?.verifyTls ?? true],
    username: [this.server?.username ?? ''],
    password: [''],
    fromEmail: [this.server?.fromEmail ?? '', [Validators.required, AppValidators.email]],
    fromName: [this.server?.fromName ?? ''],
    isDefault: [this.server?.isDefault ?? false],
  });
  protected readonly security = toSignal(this.form.controls.security.valueChanges, {initialValue: this.form.controls.security.value});
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  protected async save(formEl: HTMLElement): Promise<void> {
    if (this.saving() || !readyToSubmit(this.form, formEl)) return;
    const f = this.form.getRawValue();
    this.saving.set(true); this.serverError.set(null);
    try {
      await this.api.run(this.server ? UPDATE_EMAIL_CONFIGURATION : CREATE_EMAIL_CONFIGURATION, {input: {
        ...(this.server ? {uid: this.server.uid} : {}), name: f.name.trim(), host: f.host.trim(), port: Number(f.port), username: f.username.trim(),
        ...(f.password ? {password: f.password} : {}), useTls: f.security === 'tls', useSsl: f.security === 'ssl', verifyTls: f.verifyTls,
        fromEmail: f.fromEmail.trim(), fromName: f.fromName.trim(), isDefault: f.isDefault,
      }});
      this.toast.successSnackbar('Mail server saved.');
      this.ref.close(true);
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }
}
