import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {FormBuilder, Validators} from '@angular/forms';
import {DIALOG_FORM_IMPORTS} from '../../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../../shared/helpers/forms';
import {WorksheetDialog, WorksheetDialogData} from '../worksheet-dialog';

/** A remark on one day of a rental line (itemUid) or of the lowbed (itemUid null). Empty removes it. */
export interface RemarkDialogData extends WorksheetDialogData { itemUid: string | null; date: string; text: string; }

@Component({
  selector: 'pcw-remark-dialog',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './remark-dialog.component.html',
})
export class RemarkDialogComponent extends WorksheetDialog<RemarkDialogData> {
  protected readonly maxLength = 1000;
  protected readonly form = inject(FormBuilder).nonNullable.group({text: [this.data.text, Validators.maxLength(this.maxLength)]});

  protected submit(formEl: HTMLElement): void {
    if (!readyToSubmit(this.form, formEl)) return;
    const text = this.form.getRawValue().text.trim();
    void this.send({field: 'setWorksheetRemark', input: {itemUid: this.data.itemUid, workDate: this.data.date, text}}, text ? 'Remark saved.' : 'Remark removed.');
  }
}
