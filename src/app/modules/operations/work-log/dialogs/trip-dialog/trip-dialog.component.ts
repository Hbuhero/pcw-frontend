import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {FormBuilder, Validators} from '@angular/forms';
import {DIALOG_FORM_IMPORTS} from '../../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../../shared/helpers/forms';
import {AppValidators} from '../../../../../shared/validators/input-validators';
import {numberValidator} from '../../../../../shared/validators/number.validator';
import {money} from '../../../../../shared/helpers/worksheet-calc.helper';
import {WorksheetDialog, WorksheetDialogData, fromIso, notBefore, toIso} from '../worksheet-dialog';

export interface TripDialogData extends WorksheetDialogData { tripDate: string; }

/** Log lowbed trips: one machine shipped, a route, how many trips and the price of each. */
@Component({
  selector: 'pcw-trip-dialog',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trip-dialog.component.html',
})
export class TripDialogComponent extends WorksheetDialog<TripDialogData> {
  protected readonly minDate = fromIso(this.data.minDate);
  protected readonly form = inject(FormBuilder).group({
    tripDate: [fromIso(this.data.tripDate) as Date | null, [Validators.required, notBefore(this.data.minDate)]],
    equipmentUid: ['', Validators.required],
    tripCount: ['1', [Validators.required, numberValidator({integer: true, min: 1})]],
    price: ['', [Validators.required, numberValidator({min: 0})]],
    origin: ['', AppValidators.requiredText],
    destination: ['', AppValidators.requiredText],
  });
  /** Every machine on the rental, with its state on the line. */
  protected readonly machines = this.data.sheet.lines.flatMap(line => line.units.map(unit => ({
    value: unit.equipmentUid, label: unit.code, note: unit.active ? 'Active' : unit.returnedOn ? 'Returned' : 'Inactive',
  })));
  private readonly value = toSignal(this.form.valueChanges, {initialValue: this.form.getRawValue()});
  protected readonly total = computed(() => {
    const {tripCount, price} = this.value();
    const count = Number(tripCount), each = Number(String(price ?? '').replace(/,/g, ''));
    return count > 0 && price !== '' && Number.isFinite(count * each) ? `TZS ${money(count * each)}` : '—';
  });

  protected submit(formEl: HTMLElement): void {
    if (!readyToSubmit(this.form, formEl)) return;
    const v = this.form.getRawValue();
    void this.send({field: 'logWorksheetTrip', input: {tripDate: toIso(v.tripDate)!, equipmentUid: v.equipmentUid!, tripCount: Number(v.tripCount),
      pricePerTrip: v.price!.trim().replace(/,/g, ''), origin: v.origin!.trim(), destination: v.destination!.trim()}}, 'Lowbed trip saved.');
  }
}
