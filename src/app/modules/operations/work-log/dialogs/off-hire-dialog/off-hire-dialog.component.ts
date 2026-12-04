import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {AbstractControl, FormBuilder, ValidationErrors, Validators} from '@angular/forms';
import {DIALOG_FORM_IMPORTS} from '../../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../../shared/helpers/forms';
import {SheetLine} from '../../../../../store/entities/worksheet/worksheet.model';
import {WorksheetDialog, WorksheetDialogData, isoAfter, notBefore} from '../worksheet-dialog';

/** `return` records the days a line is off hire; `back` closes an open return. */
export interface OffHireDialogData extends WorksheetDialogData { mode: 'return' | 'back'; line: SheetLine; lastDay?: string; backDay?: string; }

const BACK_AFTER_LAST = 'Back on site must be at least two days after the last day on site';

@Component({
  selector: 'pcw-off-hire-dialog',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './off-hire-dialog.component.html',
})
export class OffHireDialogComponent extends WorksheetDialog<OffHireDialogData> {
  protected readonly returning = this.data.mode === 'return';
  protected readonly form = inject(FormBuilder).nonNullable.group({
    lastDay: [this.data.lastDay ?? '', this.returning ? [Validators.required, notBefore(this.data.minDate)] : []],
    backDay: [this.data.backDay ?? '', [...(this.returning ? [] : [Validators.required]), notBefore(this.data.minDate), (c: AbstractControl) => this.gap(c)]],
  });

  constructor() {
    super();
    this.form.controls.lastDay.valueChanges.subscribe(() => this.form.controls.backDay.updateValueAndValidity({emitEvent: false}));
  }

  /** A return needs at least one day off hire between the last day and the day back. */
  private gap(back: AbstractControl): ValidationErrors | null {
    const last = back.parent?.get('lastDay')?.value as string | undefined;
    return this.returning && last && back.value && !isoAfter(last, back.value, 2) ? {server: BACK_AFTER_LAST} : null;
  }

  protected submit(formEl: HTMLElement): void {
    if (!readyToSubmit(this.form, formEl)) return;
    const {lastDay, backDay} = this.form.getRawValue();
    const itemUid = this.data.line.itemUid;
    if (this.returning) void this.send({field: 'recordWorksheetOffHire', input: {itemUid, lastDayOnSite: lastDay, backOnSite: backDay || null}}, 'Return recorded.');
    else void this.send({field: 'recordWorksheetBackOnHire', input: {itemUid, backOnSite: backDay}}, 'Back on hire recorded.');
  }
}
