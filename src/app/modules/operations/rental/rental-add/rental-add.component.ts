import {Component, computed, effect, inject, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {AbstractControl} from '@angular/forms';
import {MAT_DIALOG_DATA, MatDialogModule} from '@angular/material/dialog';
import {Store} from '@ngrx/store';
import {SharedModule} from '../../../../shared/shared.module';
import {DynamicFormService} from '../../../../shared/components/dynamic-forms-components/dynamic-form.service';
import {FieldConfig, FieldType} from '../../../../shared/components/dynamic-forms-components/field.interface';
import {REQUIRED_VALIDATOR} from '../../../../shared/components/dynamic-forms-components/custom-validators';
import {calendarDay, pickerDate} from '../../../../shared/helpers/operational-date.helper';
import {DialogCloseGuard, DialogService} from '../../../../services/dialog.service';
import {RentalService} from '../../../../services/rental.service';
import {AuthService} from '../../../../services/auth.service';
import {AppState} from '../../../../store';
import {StoreItemActions} from '../../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../../store/entities/store-item/store-item.model';
import {resetOnSaveFailure} from '../../../../store/entities/store-item/save-failure';
import {CUSTOMER_CHOICES} from '../../../../store/entities/customer/customer.graphql';
import {Customer} from '../../../../store/entities/customer/customer.model';
import {CustomerAddComponent, CustomerAddDialogData} from '../../../management/customer/customer-add/customer-add.component';
import {EQUIPMENT_CHOICE_PAGE} from '../../../../store/entities/equipment/equipment.graphql';
import {SAVE_RENTAL} from '../../../../store/entities/rental/rental.graphql';
import {RENTAL_PAYMENT_OPTIONS, RentalEquipmentOption, RentalFormValue, toRentalInput} from '../../../../store/entities/rental/rental.model';

export interface RentalAddDialogData {
  entity: StoreItemEntity;
}

/** A selected machine with what stops it going on this rental, if anything. */
interface PreviewMachine extends RentalEquipmentOption {
  problem: string | null;
}

/** The planned end is optional, but never before the start. */
const NOT_BEFORE_START = {
  name: 'dateOrder',
  message: 'The planned end cannot be before the start date.',
  validator: (control: AbstractControl) => {
    const start = calendarDay(control.parent?.get('startDate')?.value);
    const end = calendarDay(control.value);
    return start && end && end < start ? {dateOrder: true} : null;
  },
};

const money = (amount: number, currency: string) =>
  `${currency} ${new Intl.NumberFormat('en-TZ', {maximumFractionDigits: 2}).format(amount)}`;

/**
 * Create a rental: customer and site, start (and optional planned end), the machines, operator payment
 * and notes. The machines are one paged multiselect; the summary previews each one with its
 * full-day rate and whether it is free from the start date, and the save is held back while any is not.
 * Saves through the store, so the new rental lands on top of the register.
 */
@Component({
  selector: 'rental-add',
  standalone: true,
  imports: [MatDialogModule, SharedModule],
  templateUrl: './rental-add.component.html',
  styleUrl: './rental-add.component.scss',
})
export class RentalAddComponent implements DialogCloseGuard {
  private readonly dynamicFormService = inject(DynamicFormService);
  private readonly dialog = inject(DialogService);
  private readonly rentals = inject(RentalService);
  protected readonly canAddCustomer = inject(AuthService).hasPermission('can_manage_customers');
  private readonly store: Store<AppState> = inject(Store<AppState>);
  private readonly data: RentalAddDialogData = inject(MAT_DIALOG_DATA);

  title = 'Create Rental';
  saveLoading = false;
  private readonly saveFailure = resetOnSaveFailure(this.data.entity, () => (this.saveLoading = false));
  fields: FieldConfig[] = this.formFields();
  form = this.dynamicFormService.createControl(this.fields, {operatorPaymentMode: 'THROUGH_COMPANY', equipmentUids: []});
  formError: string | null = null;

  /** Labels the pickers know; the form holds only uids. */
  protected readonly customerName = signal<string | null>(null);
  protected readonly equipment = signal<RentalEquipmentOption[]>([]);
  private readonly availability = signal<Map<string, boolean | null>>(new Map());
  protected readonly checking = signal(false);
  private availabilityRequest = 0;

  // Primitives, not the form value: the dynamic form re-validates (and re-emits) on every change detection,
  // and a signal ignores an equal primitive, so the preview only updates when a value really changes.
  protected readonly startDate = signal('');
  protected readonly plannedEndDate = signal('');
  protected readonly siteName = signal('');
  private readonly paymentMode = signal<string>('THROUGH_COMPANY');
  protected readonly paymentLabel = computed(() => RENTAL_PAYMENT_OPTIONS.find((option) => option.value === this.paymentMode())?.name || '—');

  /** Nothing picked or typed yet: the summary shows one line instead of a column of placeholders. */
  protected readonly blank = computed(() =>
    !this.customerName() && !this.siteName() && !this.startDate() && !this.plannedEndDate() && !this.equipment().length);

  protected readonly machines = computed<PreviewMachine[]>(() =>
    this.equipment().map((machine) => ({...machine, problem: this.problem(machine)})));
  /** The full-day total when every machine has a rate in one currency. */
  protected readonly referenceTotal = computed(() => {
    const machines = this.equipment();
    const currencies = new Set(machines.map((machine) => machine.currency));
    if (!machines.length || currencies.size !== 1 || machines.some((machine) => machine.dailyRate === null)) return null;
    return money(machines.reduce((sum, machine) => sum + Number(machine.dailyRate), 0), machines[0].currency || '');
  });

  constructor() {
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe((value) => {
      this.startDate.set(calendarDay(value.startDate));
      this.plannedEndDate.set(calendarDay(value.plannedEndDate));
      this.siteName.set((value.siteName || '').trim());
      this.paymentMode.set(value.operatorPaymentMode);
    });
    // Hires run until the rental is ended, so each machine must be free from the start onward.
    effect(() => {
      const start = this.startDate();
      const uids = this.equipment().map((machine) => machine.uid);
      const request = ++this.availabilityRequest;
      if (!start || !uids.length) {
        this.availability.set(new Map());
        this.checking.set(false);
        return;
      }
      this.checking.set(true);
      void this.rentals.availabilityFor(uids, start).then((result) => {
        if (request !== this.availabilityRequest) return;
        this.availability.set(result);
        this.checking.set(false);
      });
    });
  }

  canClose = async (): Promise<boolean> => {
    if (this.saveLoading) return false;
    if (!this.form.dirty) return true;
    return this.dialog.confirmation({
      title: 'Discard rental draft?', message: 'Your site, dates and equipment selections will be lost.', confirmLabel: 'Discard draft', tone: 'amber',
    });
  };

  /** The pickers report the option behind a value; keep what the preview needs. */
  onFieldData(event: {key: string; value: unknown; object: any}): void {
    if (event.key === 'customerUid') this.customerName.set(event.object?.name ?? null);
    if (event.key === 'equipmentUids') this.equipment.set(((event.object as any[]) || []).map(toMachine));
    if (event.key === 'startDate') {
      const minDate = pickerDate(calendarDay(event.value));
      this.fields = this.fields.map((field) => (field.key === 'plannedEndDate' ? {...field, minDate} : field));
    }
  }

  /**
   * The customer form opens over this one, which stays open with its draft: a missing customer should not
   * cost the site, dates and machines already entered. The saved customer comes back selected.
   */
  protected async addCustomer(): Promise<void> {
    const customer = await this.dialog.open<Customer, CustomerAddDialogData>({
      component: CustomerAddComponent,
      width: '640px',
      data: {entity: StoreItemEntity.customer, returnSaved: true},
    });
    if (!customer?.uid) return;
    // A new field object re-creates the picker, which pins `initialOptions` so it can label the new uid.
    this.fields = this.fields.map((field) => (field.key === 'customerUid' ? {...field, initialOptions: [customer]} : field));
    const control = this.form.controls['customerUid'];
    control.setValue(customer.uid);
    control.markAsDirty();
    this.customerName.set(customer.name ?? null);
    void this.rentals.refreshCustomers();
  }

  protected remove(uid: string): void {
    const control = this.form.controls['equipmentUids'];
    control.setValue((control.value as string[]).filter((value) => value !== uid));
    control.markAsDirty();
    this.equipment.update((machines) => machines.filter((machine) => machine.uid !== uid));
  }

  submitForm(value?: RentalFormValue): void {
    if (!value) return; // the dynamic form emits undefined when it is invalid; it has marked the errors
    const blocked = this.machines().find((machine) => machine.problem);
    this.formError = blocked ? `${blocked.code}: ${blocked.problem}` : this.checking() ? 'Still checking equipment availability. Try again in a moment.' : null;
    if (this.formError) return;
    this.saveLoading = true;
    this.store.dispatch(StoreItemActions.createUpdateStoreItem({
      mutation: SAVE_RENTAL,
      input: toRentalInput(value, this.equipment()),
      entity: this.data.entity,
      isInput: true,
    }));
  }

  protected rate(machine: RentalEquipmentOption): string {
    return machine.dailyRate === null || !machine.currency ? 'No catalogue rate' : money(Number(machine.dailyRate), machine.currency);
  }

  protected date(day: string): string {
    const parsed = pickerDate(day);
    return parsed ? new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}).format(parsed) : 'Not selected';
  }

  private problem(machine: RentalEquipmentOption): string | null {
    if (!machine.active) return 'Inactive equipment.';
    if (machine.dailyRate === null || !machine.currency) return 'No catalogue rate. Set one on the equipment record first.';
    if (this.availability().get(machine.uid) === false) return 'Not free from the start date.';
    return null;
  }

  private formFields(): FieldConfig[] {
    const half = 'col-span-12 md:col-span-6';
    return [
      {
        type: FieldType.paginatedselect,
        label: 'Customer',
        key: 'customerUid',
        query: CUSTOMER_CHOICES,
        pageSize: 10,
        sortField: 'name',
        optionValue: 'uid',
        dynamicPipes: [],
        validations: [REQUIRED_VALIDATOR],
        rowClass: 'col-span-12',
      },
      {type: FieldType.input, inputType: 'text', label: 'Site Name', key: 'siteName', placeholder: 'e.g. Nyerere Road interchange', validations: [REQUIRED_VALIDATOR], rowClass: half},
      {type: FieldType.input, inputType: 'text', label: 'Location / Address', key: 'siteAddress', placeholder: 'Town, region or site address', rowClass: half},
      {type: FieldType.date, label: 'Start Date', key: 'startDate', validations: [REQUIRED_VALIDATOR], rowClass: half},
      {
        type: FieldType.date,
        label: 'Planned End Date',
        key: 'plannedEndDate',
        hint: 'Optional; for reference only.',
        validations: [NOT_BEFORE_START],
        rowClass: half,
      },
      {
        // Pages active equipment from the server and searches it; picked machines stay pinned on top.
        type: FieldType.paginatedselect,
        label: 'Equipment',
        key: 'equipmentUids',
        multiple: true,
        query: EQUIPMENT_CHOICE_PAGE,
        pageSize: 10,
        sortField: 'code',
        optionValue: 'uid',
        mapFunction: (machine: RentalEquipmentOption) => ({...machine, machineName: machine.name, name: `${machine.code} — ${machine.name}`}),
        dynamicPipes: [],
        hint: 'Each machine shows in the summary with its rate and availability.',
        validations: [REQUIRED_VALIDATOR],
        rowClass: 'col-span-12',
      },
      {type: FieldType.radiobutton, label: 'Operator Payment', key: 'operatorPaymentMode', options: RENTAL_PAYMENT_OPTIONS, rowClass: 'col-span-12'},
      {type: FieldType.textarea, label: 'Notes', key: 'notes', placeholder: 'Access, contact or work instructions', rowClass: 'col-span-12'},
      {type: FieldType.button, label: 'Create Rental', rowClass: 'col-span-12'},
    ];
  }
}

/** A picker option back to the machine it came from (the option's `name` is the display label). */
function toMachine(option: any): RentalEquipmentOption {
  return {
    uid: option.uid, code: option.code, name: option.machineName ?? option.name,
    dailyRate: option.dailyRate ?? null, currency: option.currency ?? null, active: option.active !== false,
  };
}
