import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormBuilder, Validators} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../../shared/material-module/form-imports';
import {readyToSubmit} from '../../../../../shared/helpers/forms';
import {AppValidators} from '../../../../../shared/validators/input-validators';
import {hireChain} from '../../../../../shared/helpers/hire-chain.helper';
import {darDate} from '../../../../../shared/helpers/operational-date.helper';
import {DialogCloseGuard} from '../../../../../services/dialog.service';
import {RentalPreview} from '../../../../../store/entities/rental/rental.model';
import {RentalService} from '../../../../../services/rental.service';

export type RentalAction = 'EXTEND' | 'CANCEL' | 'END' | 'RELEASE' | 'RETURN';
export interface RentalActionData { action: RentalAction; rental: RentalPreview; }

const TITLES: Record<RentalAction, string> = {
  EXTEND: 'Planned end date', CANCEL: 'Cancel rental', RELEASE: 'Release a machine', RETURN: 'Return a machine', END: 'End rental',
};

/** One rental action: planned end, release or return a machine, end or cancel. Closes with true once saved. */
@Component({
  selector: 'pcw-rental-action-dialog',
  standalone: true,
  imports: [...DIALOG_FORM_IMPORTS],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './rental-action-dialog.component.html',
})
export class RentalActionDialogComponent implements DialogCloseGuard {
  private readonly data = inject<RentalActionData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<RentalActionDialogComponent, boolean>);
  private readonly service = inject(RentalService);

  protected readonly action = this.data.action;
  protected readonly rental = this.data.rental;
  protected readonly title = TITLES[this.action];
  protected readonly needsMachine = this.action === 'RELEASE' || this.action === 'RETURN';
  protected readonly form = inject(FormBuilder).nonNullable.group({
    assignmentUid: ['', this.needsMachine ? Validators.required : []],
    date: [this.action === 'EXTEND' ? this.rental.endDate || '' : darDate(), this.action === 'EXTEND' || this.action === 'CANCEL' ? [] : Validators.required],
    reason: ['', this.action === 'END' ? [] : AppValidators.requiredText],
  });
  /** Machines working an item today or later, whose hire can be cut short. */
  protected readonly releaseChoices = computed(() => (this.rental.items || []).flatMap(item => hireChain(item, darDate())
    .filter(link => !link.endDate || link.endDate >= darDate())
    .map(link => ({value: link.uid, label: `${link.equipmentName} · ${link.equipmentCode} · from ${link.startDate}`}))));
  /** Items with no machine on hire from today, because their machine was released. */
  protected readonly returnChoices = computed(() => (this.rental.items || [])
    .filter(item => !(item.hirePeriods || []).some(row => !row.endDate || row.endDate >= darDate()))
    .map(item => ({value: item.uid, label: `${item.equipmentName} · ${item.equipmentCode}`})));
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);

  canClose = (): boolean => !this.saving();

  protected async submit(formEl: HTMLElement): Promise<void> {
    if (this.saving() || !readyToSubmit(this.form, formEl)) return;
    const {assignmentUid, date, reason} = this.form.getRawValue();
    const uid = this.rental.uid;
    this.saving.set(true); this.serverError.set(null);
    try {
      switch (this.action) {
        case 'EXTEND': await this.service.extend(uid, date || null, reason); break;
        case 'CANCEL': await this.service.cancel(uid, reason); break;
        case 'RELEASE': await this.service.release(uid, assignmentUid, date, reason); break;
        case 'RETURN': await this.service.returnItem(uid, assignmentUid, date, reason); break;
        default: await this.service.end(uid, date, reason);
      }
      this.ref.close(true);
    } catch (e) { this.serverError.set((e as Error).message); } finally { this.saving.set(false); }
  }
}
