import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {AbstractControl, FormBuilder, ValidationErrors, Validators} from '@angular/forms';
import {DIALOG_FORM_IMPORTS} from '../../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../../shared/helpers/forms';
import {SheetLine} from '../../../../../store/entities/worksheet/worksheet.model';
import {WorksheetDialog, WorksheetDialogData, dateAfter, fromIso, notBefore, toIso} from '../worksheet-dialog';

/**
 * `return` records a line as off hire, `back` closes an open return, and `clear` returns a
 * span of off-hire days to on-hire by shortening or splitting overlapping records.
 */
export interface OffHireDialogData extends WorksheetDialogData {
  mode: 'return' | 'back' | 'clear';
  line: SheetLine;
  lastDay?: string; backDay?: string;
  clearFrom?: string; clearTo?: string;
}

const BACK_AFTER_LAST = 'Back on site must be at least two days after the last day on site';
const END_BEFORE_START = 'Choose a date on or after the start date';

@Component({
  selector: 'pcw-off-hire-dialog',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './off-hire-dialog.component.html',
})
export class OffHireDialogComponent extends WorksheetDialog<OffHireDialogData> {
  protected readonly returning = this.data.mode === 'return';
  protected readonly clearing = this.data.mode === 'clear';
  protected readonly minDate = fromIso(this.data.minDate);
  protected readonly form = inject(FormBuilder).group({
    lastDay: [fromIso(this.data.lastDay) as Date | null, this.returning ? [Validators.required, notBefore(this.data.minDate)] : []],
    backDay: [fromIso(this.data.backDay) as Date | null, this.clearing ? [] : [...(this.returning ? [] : [Validators.required]), notBefore(this.data.minDate), (c: AbstractControl) => this.gap(c)]],
    clearFrom: [fromIso(this.data.clearFrom) as Date | null, this.clearing ? [Validators.required] : []],
    clearTo: [fromIso(this.data.clearTo) as Date | null, this.clearing ? [Validators.required, (c: AbstractControl) => this.order(c)] : []],
  });

  constructor() {
    super();
    this.form.controls.lastDay.valueChanges.subscribe(() => this.form.controls.backDay.updateValueAndValidity({emitEvent: false}));
    this.form.controls.clearFrom.valueChanges.subscribe(() => this.form.controls.clearTo.updateValueAndValidity({emitEvent: false}));
  }

  /** A return needs at least one day off hire between the last day and the day back. */
  private gap(back: AbstractControl): ValidationErrors | null {
    const last = back.parent?.get('lastDay')?.value as Date | null;
    const value = back.value as Date | null;
    return this.returning && last && value && !dateAfter(last, value, 2) ? {server: BACK_AFTER_LAST} : null;
  }

  private order(to: AbstractControl): ValidationErrors | null {
    const from = to.parent?.get('clearFrom')?.value as Date | null;
    const value = to.value as Date | null;
    return this.clearing && from && value && value < from ? {server: END_BEFORE_START} : null;
  }

  protected submit(formEl: HTMLElement): void {
    if (!readyToSubmit(this.form, formEl)) return;
    const {lastDay, backDay, clearFrom, clearTo} = this.form.getRawValue();
    const itemUid = this.data.line.itemUid;
    if (this.clearing) void this.send({field: 'clearWorksheetOffHireRange', input: {itemUid, dateFrom: toIso(clearFrom)!, dateTo: toIso(clearTo)!}}, 'Off hire cleared.');
    else if (this.returning) void this.send({field: 'recordWorksheetOffHire', input: {itemUid, lastDayOnSite: toIso(lastDay)!, backOnSite: toIso(backDay)}}, 'Return recorded.');
    else void this.send({field: 'recordWorksheetBackOnHire', input: {itemUid, backOnSite: toIso(backDay)!}}, 'Back on hire recorded.');
  }
}
