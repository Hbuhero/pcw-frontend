import {ChangeDetectionStrategy, Component, DestroyRef, inject, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormBuilder, FormGroup, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../../shared/helpers/forms';
import {AppValidators} from '../../../../../shared/validators/input-validators';
import {numberValidator} from '../../../../../shared/validators/number.validator';
import {DialogCloseGuard} from '../../../../../services/dialog.service';
import {AccessService} from '../../../../../services/access.service';
import {WorkLogIncident} from '../../../../../store/entities/work-log/work-log.model';
import {RentalService} from '../../../../../services/rental.service';
import {WorkLogService} from '../../../../../services/work-log.service';

type RepairStatus = WorkLogIncident['repairStatus'];

export const REPAIR_STATUS_OPTIONS: {value: RepairStatus; label: string}[] = [
  {value: 'OPEN', label: 'Open'}, {value: 'UNDER_REPAIR', label: 'Under repair'}, {value: 'REPAIRED', label: 'Repaired (not yet released)'},
];

/** Record the affected machine's repair state and an optional operational cost. Closes with true once saved. */
@Component({
  selector: 'pcw-repair-update',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './repair-update.component.html',
})
export class RepairUpdateComponent implements DialogCloseGuard {
  private readonly incident = inject<WorkLogIncident>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<RepairUpdateComponent, boolean>);
  private readonly work = inject(WorkLogService);
  private readonly access = inject(AccessService);
  protected readonly rentals = inject(RentalService);
  protected readonly statuses = REPAIR_STATUS_OPTIONS;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    status: [this.incident.repairStatus || 'UNDER_REPAIR' as RepairStatus, Validators.required],
    note: ['', AppValidators.requiredText],
    // Required only once a cost is entered: an amount without a currency means nothing.
    currency: [this.rentals.currencies()[0]?.code || '', c => (c.parent as FormGroup | null)?.get('cost')?.value && !c.value ? {required: true} : null],
    cost: ['', numberValidator({min: 0, decimals: 2})],
  });
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  constructor() {
    this.form.controls.cost.valueChanges.pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(() => this.form.controls.currency.updateValueAndValidity({emitEvent: false}));
  }

  canClose = (): boolean => !this.saving();

  protected async submit(formEl: HTMLElement): Promise<void> {
    if (this.saving() || !readyToSubmit(this.form, formEl)) return;
    if (!this.access.can('can_write_breakdowns')) { this.serverError.set('Not authorised to update repairs.'); return; }
    const {status, note, currency, cost} = this.form.getRawValue();
    this.saving.set(true); this.serverError.set(null);
    try {
      await this.work.recordRepair(this.incident.uid, status, note, cost.trim().replace(/,/g, '') || null, this.access.displayName(), currency);
      this.ref.close(true);
    } catch (e) { this.serverError.set((e as Error).message); } finally { this.saving.set(false); }
  }
}
