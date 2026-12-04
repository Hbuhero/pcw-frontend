import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../../shared/helpers/forms';
import {AppValidators} from '../../../../../shared/validators/input-validators';
import {DialogCloseGuard} from '../../../../../services/dialog.service';
import {AccessService} from '../../../../../services/access.service';
import {MaintenanceTask} from '../../../../../store/entities/maintenance/maintenance.model';
import {MaintenanceService} from '../../../../../services/maintenance.service';

/** Cancel a task, keeping the reason in its history. Closes with true once saved. */
@Component({
  selector: 'pcw-cancel-task',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cancel-task.component.html',
})
export class CancelTaskComponent implements DialogCloseGuard {
  protected readonly task = inject<MaintenanceTask>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<CancelTaskComponent, boolean>);
  private readonly maintenance = inject(MaintenanceService);
  private readonly access = inject(AccessService);

  protected readonly form = inject(FormBuilder).nonNullable.group({reason: ['', AppValidators.requiredText]});
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  protected async submit(formEl: HTMLElement): Promise<void> {
    if (this.saving() || !readyToSubmit(this.form, formEl)) return;
    this.saving.set(true); this.serverError.set(null);
    try {
      await this.maintenance.cancel(this.task.uid, this.task.version, this.form.getRawValue().reason.trim(), this.access.displayName());
      this.ref.close(true);
    } catch (e) { this.serverError.set((e as Error).message); } finally { this.saving.set(false); }
  }
}
