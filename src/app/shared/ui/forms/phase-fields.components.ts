import {ChangeDetectionStrategy, Component, computed, effect, forwardRef, input, output, signal, untracked} from '@angular/core';
import {AbstractControl, FormsModule, NG_VALIDATORS, ValidationErrors, Validator} from '@angular/forms';
import {FIELD_STYLES, FieldValueAccessor, fieldId, provideValueAccessor} from './field';
import {SelectComponent, SelectOption} from './forms.components';

/** UI-level validation only; billing and minute conversion remain server/domain decisions. */
export function decimalHoursError(value: string | null | undefined, required = false): string | null {
  const text = value == null ? '' : String(value).trim();
  if (!text) return required ? 'Enter hours.' : null;
  return /^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(text)
    ? null : 'Use zero or a positive number with up to two decimal places.';
}

@Component({
  selector: 'pcw-decimal-hours-field', standalone: true,
  providers: [provideValueAccessor(() => DecimalHoursFieldComponent),
    {provide: NG_VALIDATORS, useExisting: forwardRef(() => DecimalHoursFieldComponent), multi: true}],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="label" [for]="controlId">{{ label() }}@if(required()) { <span class="req"> *</span> }</label>
    <div class="box" [class.error]="!!displayError()" [class.disabled]="isDisabled()" [class.readonly]="readonly()">
      <input class="text numeric" [id]="controlId" type="text" inputmode="decimal" autocomplete="off"
        [value]="value() ?? ''" [placeholder]="placeholder()" [disabled]="isDisabled()" [readOnly]="readonly()"
        [attr.aria-required]="required()" [attr.aria-invalid]="displayError() ? 'true' : null"
        [attr.aria-describedby]="displayError() || hint() ? controlId + '-note' : null"
        (input)="commit($any($event.target).value)" (blur)="markTouched()"/>
      <span class="unit" aria-hidden="true">h</span>
    </div>
    @if(displayError() || hint()) {
      <span class="note" [class.error]="!!displayError()" [id]="controlId + '-note'">{{ displayError() || hint() }}</span>
    }
  `,
  styles: [FIELD_STYLES, `
    .numeric { font-variant-numeric: tabular-nums; }
    .unit { color:var(--color-text-secondary); font-size:14px; font-weight:600; }
  `],
})
export class DecimalHoursFieldComponent extends FieldValueAccessor<string> implements Validator {
  readonly controlId = fieldId('pcw-hours');
  readonly label = input('Hours'); readonly placeholder = input('0.00');
  readonly hint = input<string | null>(null); readonly error = input<string | null>(null);
  readonly required = input(false); readonly readonly = input(false); readonly disabled = input(false);
  private readonly touched = signal(false);
  private validatorChanged: () => void = () => {};
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly displayError = computed(() => this.error() ||
    (this.touched() || !!this.value() ? decimalHoursError(this.value(), this.required()) : null));

  constructor() { super(); effect(() => { this.required(); this.validatorChanged(); }); }
  validate(control: AbstractControl): ValidationErrors | null {
    return decimalHoursError(control.value, this.required()) ? {decimalHours: true} : null;
  }
  registerOnValidatorChange(fn: () => void): void { this.validatorChanged = fn; }
  protected markTouched(): void { this.touched.set(true); this.onTouched(); }
}

export type PcwEntityKind = 'customer' | 'equipment' | 'operator' | 'breakdown' | 'replacement';

/** ID-valued picker. The host supplies scoped choices; changing context invalidates an old choice. */
@Component({
  selector: 'pcw-entity-picker', standalone: true, imports: [FormsModule, SelectComponent],
  providers: [provideValueAccessor(() => EntityPickerComponent)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ea-select [label]="label() || defaultLabel()" [placeholder]="placeholder()" [options]="options()"
      [ngModel]="value()" (ngModelChange)="pick($event)" [ngModelOptions]="{standalone:true}"
      [searchable]="true" [loading]="loading()" [required]="required()" [disabled]="disabled() || cvaDisabled()"
      [readonly]="readonly()" [error]="error()" [hint]="notice() || hint()"
      (searchChange)="searchChange.emit($event)"/>
  `,
  styles: [`:host { display:block; min-width:0; }`],
})
export class EntityPickerComponent extends FieldValueAccessor<string> {
  readonly kind = input.required<PcwEntityKind>(); readonly contextKey = input('');
  readonly label = input<string | null>(null); readonly placeholder = input('Choose a record');
  readonly options = input<SelectOption<string>[]>([]); readonly loading = input(false);
  readonly required = input(false); readonly readonly = input(false); readonly disabled = input(false);
  readonly hint = input<string | null>(null); readonly error = input<string | null>(null);
  readonly searchChange = output<string>(); readonly invalidated = output<string>();
  protected readonly notice = signal<string | null>(null);
  private lastContext: string | undefined;

  constructor() {
    super();
    effect(() => {
      const next = this.contextKey();
      if (this.lastContext === undefined) { this.lastContext = next; return; }
      if (next === this.lastContext) return;
      this.lastContext = next;
      untracked(() => {
        if (this.value()) this.clear('The selection was cleared because the context changed. Choose again.');
      });
    });
    effect(() => {
      const selected = this.value(), options = this.options(), loading = this.loading();
      if (!selected || loading) return;
      const option = options.find(item => item.value === selected);
      if (option?.disabled) this.clear(option.note || 'This record is no longer available. Choose another.');
    });
  }
  protected readonly defaultLabel = computed(() => ({
    customer: 'Customer', equipment: 'Equipment', operator: 'Operator',
    breakdown: 'Breakdown', replacement: 'Replacement equipment',
  })[this.kind()]);
  protected pick(value: string | null): void { this.notice.set(null); this.commit(value || null); this.onTouched(); }
  private clear(message: string): void { this.commit(null); this.notice.set(message); this.invalidated.emit(message); }
}
