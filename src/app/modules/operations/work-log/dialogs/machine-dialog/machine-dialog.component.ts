import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder, Validators} from '@angular/forms';
import {DIALOG_FORM_IMPORTS} from '../../../../../shared/material-module/form-imports';
import {SelectSearchComponent} from '../../../../../shared/components/select-search/select-search.component';
import {optionSearch} from '../../../../../shared/helpers/option-search';
import {readyToSubmit} from '../../../../../shared/helpers/forms';
import {numberValidator} from '../../../../../shared/validators/number.validator';
import {EquipmentChoice, SheetLine} from '../../../../../store/entities/worksheet/worksheet.model';
import {money} from '../../../../../shared/helpers/worksheet-calc.helper';
import {WorksheetService} from '../../../../../services/worksheet.service';
import {WorksheetDialog, WorksheetDialogData, fromIso, notBefore, toIso} from '../worksheet-dialog';

/** `add` gives a machine its own rental line; `replace` puts a substitute on `line`. */
export interface MachineDialogData extends WorksheetDialogData { mode: 'add' | 'replace'; line?: SheetLine; startDate: string; }

@Component({
  selector: 'pcw-machine-dialog',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS, SelectSearchComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './machine-dialog.component.html',
})
export class MachineDialogComponent extends WorksheetDialog<MachineDialogData> {
  private readonly worksheets = inject(WorksheetService);
  protected readonly adding = this.data.mode === 'add';
  protected readonly minDate = fromIso(this.data.minDate);
  protected readonly form = inject(FormBuilder).group({
    equipmentUid: ['', Validators.required],
    dailyRate: ['', numberValidator({min: 0})],
    startDate: [fromIso(this.data.startDate) as Date | null, [Validators.required, notBefore(this.data.minDate)]],
  });
  private readonly choices = signal<EquipmentChoice[]>([]);
  protected readonly equipment = optionSearch<string>(() => this.choices().map(row => ({
    value: row.uid, label: row.code,
    note: row.dailyRate === null ? undefined : `${row.currency || 'TZS'} ${money(row.dailyRate)}/day`,
  })), {selected: () => this.form.controls.equipmentUid.value, remote: term => this.search(term)});

  constructor() {
    super();
    void this.search('');
    // The catalogue rate prefills the daily rate, but never overwrites one already typed.
    this.form.controls.equipmentUid.valueChanges.subscribe(uid => {
      const choice = this.choices().find(row => row.uid === uid);
      if (this.adding && choice?.dailyRate != null && !this.form.controls.dailyRate.value) this.form.controls.dailyRate.setValue(String(choice.dailyRate));
    });
  }

  private async search(term: string): Promise<void> {
    try { this.choices.set(await this.worksheets.equipment(term)); } catch (e) { this.serverError.set((e as Error).message); }
  }

  protected submit(formEl: HTMLElement): void {
    if (!readyToSubmit(this.form, formEl)) return;
    const {equipmentUid, dailyRate, startDate} = this.form.getRawValue();
    const start = toIso(startDate)!;
    if (this.adding) void this.send({field: 'addWorksheetMachine', input: {equipmentUid: equipmentUid!, dailyRate: dailyRate?.trim() || null, startDate: start}}, 'Machine added to the rental.');
    else void this.send({field: 'replaceWorksheetMachine', input: {itemUid: this.data.line!.itemUid, equipmentUid: equipmentUid!, startDate: start}}, 'Replacement added.');
  }
}
