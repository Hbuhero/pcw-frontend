import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../../shared/helpers/forms';
import {AppValidators} from '../../../../../shared/validators/input-validators';
import {numberValidator} from '../../../../../shared/validators/number.validator';
import {DialogCloseGuard} from '../../../../../services/dialog.service';
import {AccessService} from '../../../../../services/access.service';
import {MaintenanceTask} from '../../../../../store/entities/maintenance/maintenance.model';
import {MaintenanceService} from '../../../../../services/maintenance.service';
import {businessTimestamp, darDate, darTime} from '../../../../../shared/helpers/operational-date.helper';

/** Record what was done on an in-progress task and close its downtime block. Closes with true once saved. */
@Component({
  selector: 'pcw-complete-task',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './complete-task.component.html',
})
export class CompleteTaskComponent implements DialogCloseGuard {
  protected readonly task = inject<MaintenanceTask>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<CompleteTaskComponent, boolean>);
  private readonly maintenance = inject(MaintenanceService);
  private readonly access = inject(AccessService);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    date: [darDate(), Validators.required],
    time: [darTime(), Validators.required],
    performedWork: ['', AppValidators.requiredText],
    cost: ['', numberValidator({min: 0, decimals: 2})],
  });
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  protected async submit(formEl: HTMLElement): Promise<void> {
    if (this.saving() || !readyToSubmit(this.form, formEl)) return;
    const {date, time, performedWork, cost} = this.form.getRawValue();
    this.saving.set(true); this.serverError.set(null);
    try {
      await this.maintenance.complete(this.task.uid, this.task.version, businessTimestamp(date, time), performedWork.trim(),
        cost.trim().replace(/,/g, '') || null, this.access.displayName());
      this.ref.close(true);
    } catch (e) { this.serverError.set((e as Error).message); } finally { this.saving.set(false); }
  }
}
