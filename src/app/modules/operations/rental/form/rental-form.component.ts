import {ChangeDetectionStrategy, Component, computed, effect, inject, signal} from '@angular/core';
import {takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop';
import {FormBuilder, FormControl, ValidatorFn, Validators} from '@angular/forms';
import {MatDialogRef} from '@angular/material/dialog';
import {DIALOG_FORM_IMPORTS} from '../../../../shared/material-module/form-imports';
import {SelectSearchComponent} from '../../../../shared/components/select-search/select-search.component';
import {focusFirstInvalid} from '../../../../shared/helpers/forms';
import {optionSearch} from '../../../../shared/helpers/option-search';
import {AppValidators} from '../../../../shared/validators/input-validators';
import {DialogCloseGuard, DialogService} from '../../../../services/dialog.service';
import {RentalService} from '../../../../services/rental.service';
import {RentalPaymentMode, RentalPeriodType} from '../../../../store/entities/rental/rental.model';

interface SelectedEquipment {uid: string; rateVersion: number; referenceDailyRate: number | null; reviewedRate: string | null; reviewedCurrency: string;}

/** The planned end, when given, must not be before the start. */
const notBeforeStart: ValidatorFn = control => {
  const start = control.parent?.get('startDate')?.value as string | undefined;
  return control.value && start && control.value < start ? {dateOrder: true} : null;
};

/**
 * Create a rental: customer and site, start (and optional planned end), the machines, operator
 * payment and notes. Opened as a dialog; closes with the new rental's uid. Closing with a draft asks first.
 */
@Component({
  selector: 'pcw-rental-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [...DIALOG_FORM_IMPORTS, SelectSearchComponent],
  templateUrl: './rental-form.component.html',
  styleUrl: './rental-form.component.scss',
})
export class RentalFormComponent implements DialogCloseGuard {
  protected readonly repository = inject(RentalService);
  private readonly ref = inject(MatDialogRef<RentalFormComponent, string>);
  private readonly dialog = inject(DialogService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly form = this.fb.group({
    customerUid: ['', Validators.required],
    siteName: ['', AppValidators.requiredText],
    siteAddress: [''],
    startDate: ['', Validators.required],
    endDate: ['', notBeforeStart],
    paymentMode: ['THROUGH_COMPANY' as RentalPaymentMode],
    notes: [''],
  });
  protected readonly newCustomer = this.fb.group({
    name: ['', AppValidators.requiredText],
    phone: ['', [AppValidators.requiredText, AppValidators.phone]],
    email: ['', AppValidators.email],
    representativeName: ['', [AppValidators.requiredText, AppValidators.personName]],
    representativePhone: ['', [AppValidators.requiredText, AppValidators.phone]],
  });
  protected readonly candidate = new FormControl('', {nonNullable: true});
  protected readonly currencyCode = new FormControl('', {nonNullable: true, validators: Validators.required});

  protected readonly selected = signal<SelectedEquipment[]>([]);
  protected readonly addingCustomer = signal(false);
  protected readonly addingBusy = signal(false);
  protected readonly customerError = signal<string | null>(null);
  protected readonly selectionError = signal<string | null>(null);
  protected readonly attempted = signal(false);
  protected readonly saving = signal(false);
  protected readonly serverError = signal<string | null>(null);
  private idempotencyKey = crypto.randomUUID();

  protected readonly value = toSignal(this.form.valueChanges, {initialValue: this.form.getRawValue()});
  protected readonly startDate = computed(() => this.value().startDate ?? '');
  protected readonly endDate = computed(() => this.value().endDate ?? '');
  private readonly periodType: RentalPeriodType = 'OPEN_ENDED';
  private readonly currency = toSignal(this.currencyCode.valueChanges, {initialValue: ''});

  protected readonly customers = optionSearch(() => this.repository.customers().map(row => ({value: row.uid, label: row.name})), {
    selected: () => this.form.controls.customerUid.value, remote: term => this.repository.searchCustomers(term),
  });
  private readonly choices = computed(() => {
    const start = this.startDate();
    return this.repository.equipment().map(row => {
      const taken = this.selected().some(item => item.uid === row.uid);
      const reason = this.repository.eligibility(row, this.periodType, start, null);
      return {value: row.uid, label: `${row.code} · ${row.name}`, note: taken ? 'Already selected' : reason || undefined, disabled: taken || !!reason};
    });
  });
  protected readonly equipmentSearch = optionSearch(() => this.choices(), {
    selected: () => this.candidate.value, remote: term => this.repository.searchEquipment(term),
  });
  protected readonly currencies = computed(() => this.repository.currencies().map(row => ({value: row.code, label: `${row.code} · ${row.name}`})));

  protected readonly customerLabel = computed(() => this.repository.customers().find(row => row.uid === this.value().customerUid)?.name || 'Choose a customer');
  protected readonly siteLabel = computed(() => (this.value().siteName ?? '').trim() || 'Add a site name');
  protected readonly paymentLabel = computed(() => this.value().paymentMode === 'PAID_ON_SITE' ? 'Paid on site' : 'Through company');
  private readonly referenceCurrency = computed(() => {
    const codes = new Set(this.selected().map(row => row.reviewedCurrency || this.currency()));
    return codes.size === 1 ? [...codes][0] : null;
  });
  protected readonly referenceTotal = computed(() => {
    if (!this.selected().length || !this.referenceCurrency()) return null;
    const rates = this.selected().map(row => row.referenceDailyRate);
    return rates.some(rate => rate === null) ? null : rates.reduce<number>((total, rate) => total + (rate || 0), 0);
  });
  protected readonly missingRate = computed(() => this.selected().some(row => row.referenceDailyRate === null));
  protected readonly selectedRows = computed(() => this.selected().map(row => {
    const equipment = this.repository.equipment().find(candidate => candidate.uid === row.uid);
    const reason = equipment ? this.repository.eligibility(equipment, this.periodType, this.startDate(), null) : 'Equipment no longer listed';
    const rateChanged = !!equipment && (equipment.catalogueRate !== row.reviewedRate || equipment.currency !== row.reviewedCurrency);
    return {...row, equipment, reason, rateChanged};
  }));

  canClose = async (): Promise<boolean> => {
    if (this.saving()) return false;
    if (!this.isDirty()) return true;
    return this.dialog.confirmation({title: 'Discard rental draft?', message: 'Your site, dates and equipment selections will be lost.', confirmLabel: 'Discard draft', tone: 'amber'});
  };

  constructor() {
    void this.repository.ensureLoaded();
    // Hires run until the rental is ended, so a machine must be free from the start onward.
    effect(() => { const start = this.startDate(); if (start) void this.repository.checkAvailability(start, null); });
    effect(() => { const list = this.repository.currencies(); if (!this.currencyCode.value && list.length) this.currencyCode.setValue(list[0].code); });
    this.form.controls.startDate.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.form.controls.endDate.updateValueAndValidity({emitEvent: false}));
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.selectionError.set(null));
  }

  private isDirty(): boolean { return this.form.dirty || this.selected().length > 0 || this.newCustomer.dirty; }

  protected async addCustomer(): Promise<void> {
    this.newCustomer.markAllAsTouched();
    if (this.newCustomer.invalid || this.addingBusy()) return;
    const value = this.newCustomer.getRawValue();
    this.addingBusy.set(true); this.customerError.set(null);
    try {
      const customer = await this.repository.addCustomer({
        name: value.name.trim(), phone: value.phone.trim(), email: value.email.trim(),
        representativeName: value.representativeName.trim(), representativePhone: value.representativePhone.trim(),
      });
      this.form.controls.customerUid.setValue(customer.uid); this.form.controls.customerUid.markAsDirty();
      this.newCustomer.reset(); this.addingCustomer.set(false);
    } catch (e) { this.customerError.set((e as Error).message); } finally { this.addingBusy.set(false); }
  }

  protected addEquipment(): void {
    const uid = this.candidate.value;
    const option = this.choices().find(row => row.value === uid);
    const equipment = this.repository.equipment().find(row => row.uid === uid);
    if (!equipment || !option || option.disabled) { this.selectionError.set(option?.note || 'Choose eligible equipment for this period.'); return; }
    this.selected.update(rows => [...rows, {uid, rateVersion: equipment.rateVersion, referenceDailyRate: equipment.referenceDailyRate,
      reviewedRate: equipment.catalogueRate ?? null, reviewedCurrency: equipment.currency}]);
    this.candidate.setValue(''); this.selectionError.set(null);
  }
  protected removeEquipment(uid: string): void { this.selected.update(rows => rows.filter(row => row.uid !== uid)); }
  protected reviewRate(uid: string): void {
    const equipment = this.repository.equipment().find(row => row.uid === uid); if (!equipment) return;
    this.selected.update(rows => rows.map(row => row.uid === uid ? {...row, rateVersion: equipment.rateVersion, referenceDailyRate: equipment.referenceDailyRate,
      reviewedRate: equipment.catalogueRate ?? null, reviewedCurrency: equipment.currency} : row));
    this.selectionError.set(null);
  }

  protected money(value: number | null, currency?: string): string {
    return value === null ? 'Rate unavailable' : `${currency || this.referenceCurrency() || ''} ${new Intl.NumberFormat('en-TZ', {maximumFractionDigits: 2}).format(value)}`;
  }
  protected date(value: string): string {
    if (!value) return 'Not selected';
    const parsed = new Date(`${value}T12:00:00+03:00`);
    return Number.isNaN(parsed.getTime()) ? 'Invalid date'
      : new Intl.DateTimeFormat('en-GB', {timeZone: 'Africa/Dar_es_Salaam', day: 'numeric', month: 'short', year: 'numeric'}).format(parsed);
  }

  protected async submit(formEl: HTMLElement): Promise<void> {
    if (this.saving()) return;
    this.attempted.set(true); this.form.markAllAsTouched();
    if (this.form.invalid || (this.missingRate() && this.currencyCode.invalid)) { this.currencyCode.markAsTouched(); focusFirstInvalid(formEl); return; }
    if (!this.selected().length) { this.flagSelection('Add at least one equipment item.', formEl); return; }
    const invalid = this.selectedRows().find(row => row.reason || row.rateChanged);
    if (invalid) { this.flagSelection(invalid.reason || `${invalid.equipment?.code}: rate changed. Review the current rate.`, formEl); return; }
    const value = this.form.getRawValue();
    this.saving.set(true); this.serverError.set(null);
    try {
      const row = await this.repository.create({currencyCode: this.currencyCode.value, customerUid: value.customerUid, siteName: value.siteName.trim(),
        siteAddress: value.siteAddress.trim(), periodType: 'OPEN_ENDED', startDate: value.startDate, endDate: value.endDate || null,
        paymentMode: value.paymentMode, notes: value.notes,
        items: this.selected().map(item => ({equipmentUid: item.uid, rateVersion: 0, reviewedDailyRate: item.reviewedRate, reviewedCurrencyCode: item.reviewedCurrency})),
        idempotencyKey: this.idempotencyKey});
      this.form.markAsPristine(); this.selected.set([]);
      this.ref.close(row.uid);
    } catch (e) { this.serverError.set((e as Error).message); } finally { this.saving.set(false); }
  }

  private flagSelection(message: string, formEl: HTMLElement): void {
    this.selectionError.set(message);
    requestAnimationFrame(() => formEl.querySelector<HTMLElement>('.equipment-error')?.focus());
  }
}
