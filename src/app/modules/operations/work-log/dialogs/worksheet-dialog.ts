import {Directive, inject, signal} from '@angular/core';
import {ValidatorFn} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {OperationError} from '../../../../services/graphql-envelope';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {Worksheet, longDate} from '../../../../store/entities/worksheet/worksheet.model';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {WorksheetCommand, WorksheetService} from '../../../../services/worksheet.service';

/** What every work-sheet dialog is opened with: the sheet it changes and the earliest date it may write. */
export interface WorksheetDialogData { sheet: Worksheet; minDate: string; title: string; sub?: string; }

/**
 * `done` carries the notice to show once the sheet reloads. `stale` means someone else saved the
 * sheet first: the page reloads it and explains, as it does for grid saves.
 */
export type WorksheetDialogResult = {done: string} | {stale: unknown};

/**
 * The shared half of every work-sheet dialog: send one command carrying the sheet's revision,
 * close on success, keep the dialog open with the message on an ordinary error, and hand a stale
 * revision back to the page, which owns reloading. Subclasses only build their form and command.
 */
@Directive()
export abstract class WorksheetDialog<D extends WorksheetDialogData = WorksheetDialogData> implements DialogCloseGuard {
  protected readonly data = inject<D>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<WorksheetDialog<D>, WorksheetDialogResult>);
  private readonly api = inject(WorksheetService);
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  protected async send(command: WorksheetCommand, done: string): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true); this.serverError.set(null);
    try {
      await this.api.run(this.data.sheet, command);
      this.saving.set(false);
      this.ref.close({done});
    } catch (error) {
      this.saving.set(false);
      if (error instanceof OperationError && error.code === WorksheetService.STALE) this.ref.close({stale: error});
      else this.serverError.set((error as Error).message);
    }
  }
}

/** Cross-field rule for date pairs: `later` must be at least `gapDays` after `earlier`. */
export function isoAfter(earlier: string, later: string, gapDays: number): boolean {
  const a = Date.parse(`${earlier}T00:00:00Z`), b = Date.parse(`${later}T00:00:00Z`);
  return b - a >= gapDays * 86_400_000;
}

/** An ISO date on or after `min` (entries are for the current month onward, as on paper). */
export function notBefore(min: string | null | undefined): ValidatorFn {
  return AppValidators.rule('notBefore', v => !min || v >= min, min ? `Choose ${longDate(min)} or later` : '');
}
