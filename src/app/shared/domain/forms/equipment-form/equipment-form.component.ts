import {ChangeDetectionStrategy, Component, computed, effect, input, output} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {AbstractControl, FormControl, FormGroup, ValidationErrors, Validators} from '@angular/forms';
import {FORM_IMPORTS} from '../../../material-module/form-imports';
import {SelectSearchComponent} from '../../../components/select-search/select-search.component';
import {optionSearch} from '../../../helpers/option-search';
import {focusFirstInvalid} from '../../../helpers/forms';
import {AppValidators} from '../../../validators/input-validators';
import {numberValidator} from '../../../validators/number.validator';
import {Currency, EquipmentInput} from '../../interfaces';
import {EquipmentDraft} from '../../../../store/entities/equipment/equipment.model';

/** Register form composition. The host supplies state and handles the emitted intent. */
@Component({
  selector: 'pcw-equipment-form', standalone: true,
  imports: [...FORM_IMPORTS, SelectSearchComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './equipment-form.component.html',
  styleUrl: './equipment-form.component.scss',
})
export class EquipmentFormComponent {
  readonly initialValue = input<EquipmentInput | null>(null); readonly readonly = input(false); readonly busy = input(false);
  readonly currencies = input<Currency[]>([]); readonly currenciesLoading = input(false); readonly showCancel = input(false);
  readonly saveDisabled = input(false);
  readonly cancelled = output<void>();
  readonly serverError = input<string | null>(null); readonly submitLabel = input('Prepare equipment payload');
  readonly submitted = output<EquipmentDraft>();

  readonly form = new FormGroup({
    code: new FormControl('', {nonNullable: true, validators: [AppValidators.requiredText, Validators.maxLength(60)]}),
    name: new FormControl('', {nonNullable: true, validators: [AppValidators.requiredText, Validators.maxLength(200)]}),
    dailyRate: new FormControl('', {nonNullable: true, validators: [Validators.required, numberValidator({min: 0, decimals: 2}), Validators.maxLength(19)]}),
    currency: new FormControl<Currency | null>(null, {validators: [Validators.required,
      c => c.value && !c.value.active ? {inactive: 'Select an active currency from the catalogue'} : null]}),
    description: new FormControl('', {nonNullable: true}),
  });
  readonly currencyOptions = computed(() => this.currencies().filter(currency => currency.active || currency.code === this.initialValue()?.currency)
    .map(currency => ({value: currency, label: `${currency.code} — ${currency.name}`, note: currency.active ? undefined : 'Inactive', disabled: !currency.active})));
  protected readonly currencySearch = optionSearch<Currency>(() => this.currencyOptions(), {selected: () => this.form.controls.currency.value});
  /** Currencies are objects; the select matches them by code, so a reloaded list keeps the choice. */
  protected readonly sameCurrency = (a: Currency | null, b: Currency | null) => a?.code === b?.code;

  constructor() {
    // A currency allows fewer decimals than the two the number rule permits (e.g. TZS allows none).
    this.form.controls.dailyRate.addValidators(c => this.precision(c));
    this.form.controls.currency.valueChanges.pipe(takeUntilDestroyed())
      .subscribe(() => this.form.controls.dailyRate.updateValueAndValidity({emitEvent: false}));
    effect(() => this.busy() || this.readonly() ? this.form.disable({emitEvent: false}) : this.form.enable({emitEvent: false}));
    effect(() => {
      const value = this.initialValue();
      this.form.reset({code: value?.code || '', name: value?.name || '', dailyRate: value?.dailyRate || '', currency: null, description: value?.description || ''});
    });
    effect(() => {
      const currencies = this.currencies();
      const control = this.form.controls.currency;
      const code = control.dirty ? control.value?.code : this.initialValue()?.currency;
      control.setValue(currencies.find(currency => currency.code === code) || null, {emitEvent: false});
      this.form.controls.dailyRate.updateValueAndValidity({emitEvent: false});
    });
  }

  private precision(control: AbstractControl): ValidationErrors | null {
    const places = this.form?.controls.currency.value?.decimalPlaces;
    const fraction = String(control.value).trim().split('.')[1] || '';
    return places !== undefined && /[1-9]/.test(fraction.slice(places))
      ? {currencyPrecision: `Use at most ${places} decimal place${places === 1 ? '' : 's'} for this currency`} : null;
  }

  isDirty(): boolean { return this.form.dirty; }

  submit(nativeForm: HTMLElement): void {
    if (this.readonly() || this.busy() || this.currenciesLoading() || this.saveDisabled()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) { focusFirstInvalid(nativeForm); return; }
    const value = this.form.getRawValue();
    this.submitted.emit({...value, currency: value.currency!, code: value.code.trim(), name: value.name.trim(),
      dailyRate: value.dailyRate.trim().replace(/,/g, ''), description: value.description.trim()});
  }
}
