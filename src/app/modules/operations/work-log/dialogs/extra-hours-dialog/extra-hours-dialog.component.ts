import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {FormBuilder, Validators} from '@angular/forms';
import {DIALOG_FORM_IMPORTS} from '../../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../../shared/helpers/forms';
import {AppValidators} from '../../../../../shared/validators/input-validators';
import {numberValidator} from '../../../../../shared/validators/number.validator';
import {SheetLine} from '../../../../../store/entities/worksheet/worksheet.model';
import {WorksheetDialog, WorksheetDialogData} from '../worksheet-dialog';

/**
 * `rate`: the line's price per extra hour (empty = daily rate ÷ 8).
 * `day`: one date's extra hours and, optionally, one total charge for them.
 */
export interface ExtraHoursDialogData extends WorksheetDialogData {
  mode: 'rate' | 'day'; line: SheetLine; date?: string; rate?: string; hours?: string; dayPrice?: string;
}

const halfHours = AppValidators.rule('halfHours', v => (Number(v) * 2) % 1 === 0, 'Use half-hour steps, e.g. 1.5');

@Component({
  selector: 'pcw-extra-hours-dialog',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './extra-hours-dialog.component.html',
})
export class ExtraHoursDialogComponent extends WorksheetDialog<ExtraHoursDialogData> {
  protected readonly perDay = this.data.mode === 'day';
  protected readonly form = inject(FormBuilder).nonNullable.group({
    rate: [this.data.rate ?? '', numberValidator({min: 0})],
    hours: [this.data.hours ?? '', this.perDay ? [Validators.required, numberValidator({min: 0.5, max: 16}), halfHours] : []],
    dayPrice: [this.data.dayPrice ?? '', numberValidator({min: 0})],
  });

  protected submit(formEl: HTMLElement): void {
    if (!readyToSubmit(this.form, formEl)) return;
    const {rate, hours, dayPrice} = this.form.getRawValue();
    const itemUid = this.data.line.itemUid;
    if (this.perDay) void this.send({field: 'setWorksheetExtraHoursDay', input: {itemUid, workDate: this.data.date!, hours: hours.trim(), dayPrice: dayPrice.trim() || null}}, 'Day price saved.');
    else void this.send({field: 'setWorksheetExtraHourRate', input: {itemUid, rate: rate.trim() || null}}, 'Extra-hour price saved.');
  }
}
