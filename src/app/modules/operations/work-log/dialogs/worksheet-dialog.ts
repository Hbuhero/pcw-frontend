import {Directive, inject, signal} from '@angular/core';
import {ValidatorFn} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {OperationError} from '../../../../services/graphql-envelope';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {Worksheet, longDate} from '../../../../store/entities/worksheet/worksheet.model';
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

/** Form controls behind MatDatepicker hold `Date` values; the API wants ISO day strings. */
const pad = (n: number): string => String(n).padStart(2, '0');
export const toIso = (value: Date | null | undefined): string | null =>
  value instanceof Date ? `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}` : null;
export const fromIso = (value: string | null | undefined): Date | null => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** Cross-field rule for date pairs: `later` must be at least `gapDays` after `earlier`. */
export function dateAfter(earlier: Date | null, later: Date | null, gapDays: number): boolean {
  if (!earlier || !later) return true;
  return later.getTime() - earlier.getTime() >= gapDays * 86_400_000;
}

/**
 * A date on or after `min` (dialog entries are for the current month onward, as on paper).
 * Reads the control itself: MatDatepicker stores a `Date`, and `AppValidators.rule` would
 * stringify that to a locale date before the test ever saw it.
 */
export function notBefore(min: string | null | undefined): ValidatorFn {
  const message = min ? `Choose ${longDate(min)} or later` : '';
  return control => {
    if (!min) return null;
    const raw = control.value;
    if (raw == null || raw === '') return null;
    const iso = toIso(raw instanceof Date ? raw : fromIso(typeof raw === 'string' ? raw : null));
    return !iso || iso >= min ? null : {notBefore: message};
  };
}
