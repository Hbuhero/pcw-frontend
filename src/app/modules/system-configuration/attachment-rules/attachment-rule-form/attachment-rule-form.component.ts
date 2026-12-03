import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop';
import {FormBuilder, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../shared/helpers/forms';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {numberValidator} from '../../../../shared/validators/number.validator';
import {ApiService, errorMessage} from '../../../../services/api.service';
import {DialogCloseGuard, DialogService} from '../../../../services/dialog.service';
import {NotificationService} from '../../../../services/notification.service';
import {DELETE_ATTACHMENT_DEFINITION, SAVE_ATTACHMENT_DEFINITION} from '../../../../store/entities/system-configuration/files.graphql';
import {AttachmentRuleFormData, FileKind} from '../attachment-rule.model';

/** Add, edit or delete a document type and the files it accepts. Closes with true when something changed. */
@Component({
  selector: 'pcw-attachment-rule-form',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './attachment-rule-form.component.html',
})
export class AttachmentRuleFormComponent implements DialogCloseGuard {
  private readonly data = inject<AttachmentRuleFormData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<AttachmentRuleFormComponent, boolean>);
  private readonly api = inject(ApiService);
  private readonly toast = inject(NotificationService);
  private readonly dialog = inject(DialogService);

  protected readonly definition = this.data.definition;
  private readonly d = this.definition;
  protected readonly kinds: Array<{value: FileKind; label: string; note: string}> = [
    {value: 'Document', label: 'Document', note: 'PDF, Word, spreadsheets'}, {value: 'Image', label: 'Image', note: 'Photos and scans'},
  ];
  protected readonly form = inject(FormBuilder).nonNullable.group({
    nameEn: [this.d?.name.en ?? '', AppValidators.requiredText],
    nameSw: [this.d?.name.sw ?? ''],
    descriptionEn: [this.d?.description.en ?? '', Validators.maxLength(600)],
    descriptionSw: [this.d?.description.sw ?? '', Validators.maxLength(600)],
    kind: [(this.d?.kind ?? 'Document') as FileKind],
    allowedExtensions: [[...(this.d?.allowedExtensions ?? [])] as string[]],
    maxSizeMb: [this.d?.maxSizeMb ? String(this.d.maxSizeMb) : '', numberValidator({integer: true, min: 1})],
    isActive: [this.d?.isActive ?? true],
  });
  protected readonly kind = toSignal(this.form.controls.kind.valueChanges, {initialValue: this.form.controls.kind.value});
  protected readonly extensionOptions = computed(() =>
    this.data.extensions.filter(e => e.kind === this.kind()).map(e => ({value: e.extension, label: e.label || e.extension})));
  protected readonly saving = signal(false);
  protected readonly deleting = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving() && !this.deleting();

  constructor() {
    // Types of the other kind are dropped when the kind changes: the backend would reject them.
    this.form.controls.kind.valueChanges.pipe(takeUntilDestroyed()).subscribe(kind => {
      const allowed = new Set(this.data.extensions.filter(e => e.kind === kind).map(e => e.extension));
      const picked = this.form.controls.allowedExtensions;
      picked.setValue(picked.value.filter(e => allowed.has(e)));
    });
  }

  protected async save(formEl: HTMLElement): Promise<void> {
    if (this.saving() || !readyToSubmit(this.form, formEl)) return;
    const f = this.form.getRawValue();
    const size = f.maxSizeMb.trim();
    this.saving.set(true); this.serverError.set(null);
    try {
      await this.api.run(SAVE_ATTACHMENT_DEFINITION, {input: {
        ...(this.d ? {uid: this.d.uid} : {}), name: {en: f.nameEn.trim(), sw: f.nameSw.trim()},
        description: {en: f.descriptionEn.trim(), sw: f.descriptionSw.trim()},
        kind: f.kind, allowedExtensions: f.allowedExtensions, maxSizeMb: size ? Number(size) : 0, isActive: f.isActive,
      }});
      this.toast.successSnackbar('Document type saved.');
      this.ref.close(true);
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.saving.set(false); }
  }

  protected async remove(): Promise<void> {
    if (!this.d) return;
    if (!await this.dialog.confirmation({title: `Delete ${this.d.name.en || this.d.code}?`, tone: 'rose', confirmLabel: 'Delete',
      message: 'Only a type with no files can be deleted. One that has files can be turned off instead.'})) return;
    this.deleting.set(true); this.serverError.set(null);
    try {
      const {message} = await this.api.run(DELETE_ATTACHMENT_DEFINITION, {uid: this.d.uid});
      this.toast.successSnackbar(message);
      this.ref.close(true);
    } catch (e) { this.serverError.set(errorMessage(e)); } finally { this.deleting.set(false); }
  }
}
