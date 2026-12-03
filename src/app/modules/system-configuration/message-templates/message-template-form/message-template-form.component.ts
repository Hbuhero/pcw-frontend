import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {FormBuilder, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../shared/helpers/forms';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {DialogCloseGuard, DialogService} from '../../../../services/dialog.service';
import {NotificationService} from '../../../../services/notification.service';
import {
  CREATE_NOTIFICATION_TEMPLATE, DELETE_NOTIFICATION_TEMPLATE, UPDATE_NOTIFICATION_TEMPLATE,
} from '../../../../store/entities/system-configuration/messaging.graphql';
import {Channel, CHANNELS, MessageTemplateFormData} from '../message-template.model';

/** Add, edit or delete a message template. Closes with true when something changed. */
@Component({
  selector: 'pcw-message-template-form',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './message-template-form.component.html',
})
export class MessageTemplateFormComponent implements DialogCloseGuard {
  private readonly data = inject<MessageTemplateFormData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<MessageTemplateFormComponent, boolean>);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);
  private readonly dialog = inject(DialogService);

  protected readonly template = this.data.template;
  protected readonly categories = this.data.categories;
  protected readonly channels = CHANNELS;
  private readonly t = this.template;
  protected readonly form = inject(FormBuilder).nonNullable.group({
    name: [this.t?.name ?? '', AppValidators.requiredText],
    category: [this.t?.category ?? '', Validators.required],
    channel: [(this.t?.channel ?? 'EMAIL') as Channel],
    subject: [this.t?.subject ?? ''],
    body: [this.t?.body ?? '', AppValidators.requiredText],
    isActive: [this.t?.isActive ?? true],
  });
  protected readonly channel = toSignal(this.form.controls.channel.valueChanges, {initialValue: this.form.controls.channel.value});
  private readonly category = toSignal(this.form.controls.category.valueChanges, {initialValue: this.form.controls.category.value});
  protected readonly body = toSignal(this.form.controls.body.valueChanges, {initialValue: this.form.controls.body.value});
  protected readonly categoryHint = computed(() => this.categories.find(c => c.code === this.category())?.description || null);
  protected readonly saving = signal(false);
  protected readonly deleting = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving() && !this.deleting();

  protected async save(formEl: HTMLElement): Promise<void> {
    if (this.saving() || !readyToSubmit(this.form, formEl)) return;
    const f = this.form.getRawValue();
    this.saving.set(true); this.serverError.set(null);
    try {
      await this.api.run(this.t ? UPDATE_NOTIFICATION_TEMPLATE : CREATE_NOTIFICATION_TEMPLATE, {input: {
        ...(this.t ? {uid: this.t.uid} : {}), name: f.name.trim(), category: f.category, channel: f.channel,
        subject: f.channel === 'SMS' ? '' : f.subject.trim(), body: f.body, isActive: f.isActive,
      }});
      this.toast.successSnackbar('Template saved.');
      this.ref.close(true);
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }

  protected async remove(): Promise<void> {
    if (!this.t) return;
    if (!await this.dialog.confirmation({title: `Delete ${this.t.name}?`, message: 'Messages of this kind go back to the built-in wording.',
      tone: 'rose', confirmLabel: 'Delete'})) return;
    this.deleting.set(true); this.serverError.set(null);
    try {
      const {message} = await this.api.run(DELETE_NOTIFICATION_TEMPLATE, {uid: this.t.uid});
      this.toast.successSnackbar(message);
      this.ref.close(true);
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.deleting.set(false); }
  }
}
