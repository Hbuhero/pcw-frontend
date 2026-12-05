import {Component, inject} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialogModule, MatDialogRef} from '@angular/material/dialog';
import {SharedModule} from '../../../../shared/shared.module';
import {DynamicFormService} from '../../../../shared/components/dynamic-forms-components/dynamic-form.service';
import {FieldConfig, FieldType} from '../../../../shared/components/dynamic-forms-components/field.interface';
import {REQUIRED_VALIDATOR} from '../../../../shared/components/dynamic-forms-components/custom-validators';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {hireChain} from '../../../../shared/helpers/hire-chain.helper';
import {darDate, pickerDate} from '../../../../shared/helpers/operational-date.helper';
import {DialogCloseGuard} from '../../../../services/dialog.service';
import {RentalService} from '../../../../services/rental.service';
import {RentalAction, RentalPreview} from '../../../../store/entities/rental/rental.model';

export type {RentalAction} from '../../../../store/entities/rental/rental.model';

export interface RentalActionDialogData {
  action: RentalAction;
  rental: RentalPreview;
}

interface RentalActionValue {
  assignmentUid?: string;
  date?: string;
  reason?: string;
}

const TITLES: Record<RentalAction, string> = {
  EXTEND: 'Planned End Date', CANCEL: 'Cancel Rental', RELEASE: 'Release a Machine', RETURN: 'Return a Machine', END: 'End Rental',
};
const SAVE_LABELS: Record<RentalAction, string> = {
  EXTEND: 'Save', CANCEL: 'Cancel rental', RELEASE: 'Release machine', RETURN: 'Return machine', END: 'End rental',
};
const REQUIRED_TEXT = {name: 'required', message: 'This field is required', validator: AppValidators.requiredText};

/** One rental action: planned end, release or return a machine, end or cancel. Closes with true once saved. */
@Component({
  selector: 'rental-action-dialog',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './rental-action-dialog.component.html',
})
export class RentalActionDialogComponent implements DialogCloseGuard {
  private readonly data = inject<RentalActionDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<RentalActionDialogComponent, boolean>);
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly service = inject(RentalService);

  protected readonly action = this.data.action;
  protected readonly rental = this.data.rental;
  title = TITLES[this.action];
  saveLoading = false;
  serverError: string | null = null;
  fields: FieldConfig[] = this.formFields();
  form = this.dynamicFormService.createControl(this.fields, {});

  constructor() {
    // Local dates, so the picker shows the same calendar day whatever the browser's time zone.
    const date = this.action === 'EXTEND' ? this.rental.endDate : this.action === 'CANCEL' ? null : darDate();
    if (date) this.form.patchValue({date: pickerDate(date)});
  }

  canClose = (): boolean => !this.saveLoading;

  async submitForm(value?: RentalActionValue): Promise<void> {
    if (!value || this.saveLoading) return; // undefined: the dynamic form found it invalid and marked the errors
    const {assignmentUid = '', date = '', reason = ''} = value;
    const uid = this.rental.uid;
    this.saveLoading = true;
    this.serverError = null;
    try {
      switch (this.action) {
        case 'EXTEND': await this.service.extend(uid, date || null, reason); break;
        case 'CANCEL': await this.service.cancel(uid, reason); break;
        case 'RELEASE': await this.service.release(uid, assignmentUid, date, reason); break;
        case 'RETURN': await this.service.returnItem(uid, assignmentUid, date, reason); break;
        default: await this.service.end(uid, date, reason);
      }
      this.dialogRef.close(true);
    } catch (error) {
      this.serverError = (error as Error).message;
    } finally {
      this.saveLoading = false;
    }
  }

  private formFields(): FieldConfig[] {
    const fields: FieldConfig[] = [];
    if (this.action === 'RELEASE' || this.action === 'RETURN') {
      const release = this.action === 'RELEASE';
      fields.push({
        type: FieldType.select,
        label: release ? 'Machine' : 'Rental Item',
        key: 'assignmentUid',
        options: release ? this.releaseChoices() : this.returnChoices(),
        hint: release
          ? 'The machine works its last day here and is free from the next day. Log every day up to the last day first; a day with no work can be logged with no hours.'
          : "The item's own machine goes back on hire from this date until the rental ends, at the same agreed rate.",
        validations: [REQUIRED_VALIDATOR],
        rowClass: 'col-span-12',
      });
    }
    if (this.action === 'EXTEND') {
      fields.push({
        type: FieldType.date,
        label: 'Planned End Date',
        key: 'date',
        minDate: pickerDate(this.rental.startDate),
        hint: 'For reference only. The rental stays open and work can still be logged after this date. Leave it empty to clear it.',
        rowClass: 'col-span-12',
      });
    } else if (this.action !== 'CANCEL') {
      fields.push({
        type: FieldType.date,
        label: this.action === 'RETURN' ? 'Back on Hire From' : 'Last Day on Hire',
        key: 'date',
        minDate: pickerDate(this.rental.startDate),
        hint: this.action === 'END' ? 'Every machine on this rental is free from the next day. Work after this date must be voided first.' : undefined,
        validations: [REQUIRED_VALIDATOR],
        rowClass: 'col-span-12',
      });
    }
    fields.push(
      {
        type: FieldType.textarea,
        label: this.action === 'END' ? 'Reason (optional)' : 'Reason',
        key: 'reason',
        validations: this.action === 'END' ? [] : [REQUIRED_TEXT],
        rowClass: 'col-span-12',
      },
      {type: FieldType.button, label: SAVE_LABELS[this.action], rowClass: 'col-span-12'},
    );
    return fields;
  }

  /** Machines working an item today or later, whose hire can be cut short. */
  private releaseChoices() {
    const today = darDate();
    return (this.rental.items || []).flatMap((item) => hireChain(item, today)
      .filter((link) => !link.endDate || link.endDate >= today)
      .map((link) => ({value: link.uid, name: `${link.equipmentName} · ${link.equipmentCode} · from ${link.startDate}`})));
  }

  /** Items with no machine on hire from today, because their machine was released. */
  private returnChoices() {
    const today = darDate();
    return (this.rental.items || [])
      .filter((item) => !(item.hirePeriods || []).some((row) => !row.endDate || row.endDate >= today))
      .map((item) => ({value: item.uid, name: `${item.equipmentName} · ${item.equipmentCode}`}));
  }
}
