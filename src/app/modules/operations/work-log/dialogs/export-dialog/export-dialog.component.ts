import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {AbstractControl, FormBuilder, ValidationErrors, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../../shared/helpers/forms';
import {fromIso, toIso} from '../worksheet-dialog';

export type ExportRange = 'month' | 'rental' | 'custom';
export interface ExportRequest { kind: 'report' | 'invoice'; withPrices: boolean; range: ExportRange; from: string; to: string; }
export interface ExportDialogData { monthLabel: string; withPrices: boolean; from: string; to: string; }

/** Choose a printable report or an invoice; closes with the {@link ExportRequest}. Nothing is saved here. */
@Component({
  selector: 'pcw-export-dialog',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './export-dialog.component.html',
})
export class ExportDialogComponent {
  protected readonly data = inject<ExportDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<ExportDialogComponent, ExportRequest>);
  protected readonly form = inject(FormBuilder).group({
    kind: ['report' as ExportRequest['kind']],
    withPrices: [this.data.withPrices],
    range: ['month' as ExportRange],
    from: [fromIso(this.data.from) as Date | null, Validators.required],
    to: [fromIso(this.data.to) as Date | null, [Validators.required, (c: AbstractControl) => this.order(c)]],
  });

  constructor() {
    // Custom dates only count (and only validate) for a custom invoice period.
    const sync = () => {
      const custom = this.form.controls.kind.value === 'invoice' && this.form.controls.range.value === 'custom';
      for (const c of [this.form.controls.from, this.form.controls.to]) if (custom) c.enable({emitEvent: false}); else c.disable({emitEvent: false});
    };
    sync();
    this.form.controls.kind.valueChanges.subscribe(sync);
    this.form.controls.range.valueChanges.subscribe(sync);
    this.form.controls.from.valueChanges.subscribe(() => this.form.controls.to.updateValueAndValidity({emitEvent: false}));
  }

  private order(to: AbstractControl): ValidationErrors | null {
    const from = to.parent?.get('from')?.value as Date | null;
    const value = to.value as Date | null;
    return from && value && from > value ? {dateOrder: true} : null;
  }

  protected submit(formEl: HTMLElement): void {
    if (!readyToSubmit(this.form, formEl)) return;
    const v = this.form.getRawValue();
    this.ref.close({kind: v.kind!, withPrices: !!v.withPrices, range: v.range!, from: toIso(v.from) ?? '', to: toIso(v.to) ?? ''});
  }
}
