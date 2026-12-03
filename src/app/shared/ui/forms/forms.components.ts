import {ChangeDetectionStrategy, Component, computed, input, output, signal} from '@angular/core';
import {IconComponent} from '../core/icon.component';
import {FIELD_STYLES, FieldValueAccessor, fieldId, provideValueAccessor} from './field';
import {nf, Tone, toneColor} from '../tone';

@Component({
  selector: 'ea-input', standalone: true, imports: [IconComponent],
  providers: [provideValueAccessor(() => InputComponent)], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (label()) { <label class="label" [for]="controlId">{{ label() }}@if (required()) {<span class="req"> *</span>}</label> }
    <div class="box" [class.error]="!!error()" [class.disabled]="isDisabled()" [class.readonly]="readonly()">
      @if (icon()) { <ea-icon [name]="icon()!" [size]="18" color="var(--color-text-secondary)"/> }
      <input class="text" [id]="controlId" [type]="inputType()" [value]="value() ?? ''" [placeholder]="placeholder()"
        [disabled]="isDisabled()" [readOnly]="readonly()" [required]="required()" [attr.maxlength]="maxLength()"
        [attr.name]="name()" [attr.autocomplete]="autocomplete()" [attr.min]="min()" [attr.max]="max()" [attr.step]="step()"
        [attr.aria-invalid]="error() ? 'true' : null" [attr.aria-describedby]="error() || hint() ? controlId + '-note' : null"
        (input)="commit($any($event.target).value)" (blur)="onTouched(); blurred.emit()"/>
      @if (suffix()) { <span class="suffix">{{ suffix() }}</span> }
      @if (type() === 'password' && revealable()) {
        <button type="button" class="reveal" [disabled]="isDisabled()" [attr.aria-controls]="controlId" [attr.aria-pressed]="revealed()"
          [attr.aria-label]="revealed() ? 'Hide password' : 'Show password'" [attr.title]="revealed() ? 'Hide password' : 'Show password'"
          (click)="revealed.set(!revealed())"><ea-icon [name]="revealed() ? 'eyeOff' : 'eye'" [size]="18" color="var(--color-text-secondary)"/></button>
      }
      <ng-content select="[suffix]"/>
    </div>
    @if (error() || hint()) { <span class="note" [id]="controlId + '-note'" [class.error]="!!error()">{{ error() || hint() }}</span> }
  `, styles: [FIELD_STYLES, `.suffix { color: var(--color-text-secondary); font-size: 14px; }
    /* The toggle stays inside the 24px text line so a password box is exactly as tall as any other
       field; the ::before pseudo-element widens only the tap target to 44px, not the layout. */
    .reveal { position: relative; display: grid; place-items: center; flex-shrink: 0; width: 24px; height: 24px; padding: 0;
      border: 0; border-radius: 6px; background: transparent; cursor: pointer; }
    .reveal::before { content: ''; position: absolute; inset: -10px; }
    .reveal:hover:not(:disabled) { background: var(--color-surface-subtle); }
    .reveal:focus-visible { outline: none; box-shadow: var(--ring-focus); }
    .reveal:disabled { cursor: not-allowed; opacity: .5; }`],
})
export class InputComponent extends FieldValueAccessor<string> {
  readonly controlId = fieldId();
  readonly label = input<string | null>(null); readonly placeholder = input(''); readonly type = input('text');
  readonly hint = input<string | null>(null); readonly error = input<string | null>(null);
  readonly icon = input<string | null>(null); readonly suffix = input<string | null>(null);
  readonly required = input(false); readonly disabled = input(false); readonly readonly = input(false);
  readonly maxLength = input<number | null>(null); readonly name = input<string | null>(null); readonly autocomplete = input<string | null>(null);
  readonly min = input<number | string | null>(null); readonly max = input<number | string | null>(null); readonly step = input<number | string | null>(null);
  readonly blurred = output<void>(); protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  /** type="password" gets a built-in show/hide toggle; set false to opt out. */
  readonly revealable = input(true);
  protected readonly revealed = signal(false);
  protected readonly inputType = computed(() => this.type() === 'password' && this.revealed() ? 'text' : this.type());
}

@Component({
  selector: 'ea-textarea', standalone: true, providers: [provideValueAccessor(() => TextareaComponent)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (label()) { <label class="label" [for]="controlId">{{ label() }}@if (required()) {<span class="req"> *</span>}</label> }
    <div class="box" [class.error]="!!error()" [class.disabled]="isDisabled()" [class.readonly]="readonly()">
      <textarea class="text" [id]="controlId" [rows]="rows()" [value]="value() ?? ''" [placeholder]="placeholder()"
        [disabled]="isDisabled()" [readOnly]="readonly()" [required]="required()" [attr.maxlength]="maxLength()"
        [attr.aria-invalid]="error() ? 'true' : null" [attr.aria-describedby]="error() || hint() ? controlId + '-note' : null"
        (input)="commit($any($event.target).value)" (blur)="onTouched()"></textarea>
    </div>
    @if (error() || hint()) { <span class="note" [id]="controlId + '-note'" [class.error]="!!error()">{{ error() || hint() }}</span> }
  `, styles: [FIELD_STYLES, 'textarea { resize: vertical; }'],
})
export class TextareaComponent extends FieldValueAccessor<string> {
  readonly controlId = fieldId(); readonly label = input<string | null>(null); readonly placeholder = input(''); readonly rows = input(4);
  readonly hint = input<string | null>(null); readonly error = input<string | null>(null);
  readonly required = input(false); readonly disabled = input(false); readonly readonly = input(false); readonly maxLength = input<number | null>(null);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
}

export interface SelectOption<T = unknown> { value: T; label: string; note?: string; disabled?: boolean; }
@Component({
  selector: 'ea-select', standalone: true, providers: [provideValueAccessor(() => SelectComponent)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (label()) { <label class="label" [for]="controlId">{{ label() }}@if (required()) {<span class="req"> *</span>}</label> }
    @if (searchable()) {
      <div class="box">
        <input class="text" type="search" [disabled]="isDisabled() || readonly()" [value]="searchText"
          [attr.aria-label]="'Search ' + (label() || 'options')" placeholder="Search code or name"
          (input)="search($any($event.target).value)" (blur)="onTouched()"/>
      </div>
    }
    <div class="box" [class.error]="!!error()" [class.disabled]="isDisabled() || readonly()">
      <select class="text" [id]="controlId" [disabled]="isDisabled() || readonly()" [required]="required()"
        [value]="selectedIndex()" [attr.aria-invalid]="error() ? 'true' : null"
        [attr.aria-describedby]="error() || hint() ? controlId + '-note' : null"
        [attr.aria-busy]="loading()" (change)="pickIndex($any($event.target).value)" (blur)="onTouched()">
        <option value="" [selected]="selectedIndex() === ''">{{ placeholder() }}</option>
        @for (option of options(); track option.value; let i = $index) {
          @if (matches(option) || option.value === value()) {
            <option [value]="i" [selected]="option.value === value()" [disabled]="!!option.disabled">{{ option.label }}{{ option.note ? ' · ' + option.note : '' }}</option>
          }
        }
        @if (!loading() && !hasMatches()) { <option disabled>No matching choices</option> }
      </select>
    </div>
    @if (loading()) { <span class="note" role="status">Updating choices…</span> }
    @else if (!hasMatches()) { <span class="note" role="status">No choices match this search.</span> }
    @if (error() || hint()) { <span class="note" [id]="controlId + '-note'" [class.error]="!!error()">{{ error() || hint() }}</span> }
  `, styles: [FIELD_STYLES, 'select { cursor: pointer; } select:disabled { cursor: default; }'],
})
export class SelectComponent<T = unknown> extends FieldValueAccessor<T> {
  readonly controlId = fieldId(); readonly label = input<string | null>(null); readonly options = input<SelectOption<T>[]>([]);
  readonly placeholder = input('Select'); readonly searchable = input(false); readonly loading = input(false);
  readonly hint = input<string | null>(null); readonly error = input<string | null>(null);
  readonly required = input(false); readonly disabled = input(false); readonly readonly = input(false);
  readonly selectionChange = output<SelectOption<T>>(); readonly searchChange = output<string>();
  protected searchText = '';
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly selectedIndex = computed(() => { const i = this.options().findIndex(o => o.value === this.value()); return i < 0 ? '' : String(i); });
  protected matches(option: SelectOption<T>): boolean { return (option.label + ' ' + (option.note || '')).toLowerCase().includes(this.searchText.toLowerCase()); }
  protected hasMatches(): boolean { return this.options().some(option => this.matches(option)); }
  protected search(text: string): void { this.searchText = text; this.searchChange.emit(text); }
  protected pickIndex(index: string): void {
    if (this.isDisabled() || this.readonly()) return;
    if (index === '') { this.commit(null); this.onTouched(); return; }
    const option = this.options()[Number(index)];
    if (!option || option.disabled) return;
    this.commit(option.value); this.selectionChange.emit(option); this.onTouched();
  }
}

@Component({
  selector: 'ea-checkbox', standalone: true, providers: [provideValueAccessor(() => CheckboxComponent)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<label><input type="checkbox" [checked]="!!value()" [disabled]="isDisabled() || readonly()"
    (change)="toggle()" (blur)="onTouched()"/><span>{{ label() }}<ng-content/>@if (sub()) {<small>{{ sub() }}</small>}</span></label>`,
  styles: [`:host { display: block; } label { display: flex; align-items: center; gap: 12px; min-height: 44px; cursor: pointer; }
    input { width: 20px; height: 20px; accent-color: var(--color-accent); flex-shrink: 0; }
    span { font: 400 14px/22px var(--font-ui); } small { display: block; color: var(--color-text-secondary); font-size: 12px; }`],
})
export class CheckboxComponent extends FieldValueAccessor<boolean> {
  readonly label = input<string | null>(null); readonly sub = input<string | null>(null); readonly disabled = input(false); readonly readonly = input(false);
  readonly changed = output<boolean>(); protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected toggle(): void { if (this.isDisabled() || this.readonly()) return; const next = !this.value(); this.commit(next); this.changed.emit(next); this.onTouched(); }
}

export interface ChoiceOption<T = unknown> { value: T; label: string; note?: string; count?: number | null; tone?: Tone | string; disabled?: boolean; }
@Component({
  selector: 'ea-radio-group', standalone: true, providers: [provideValueAccessor(() => RadioGroupComponent)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<fieldset [disabled]="disabled() || cvaDisabled() || readonly()">
    @if (label()) {<legend>{{ label() }}</legend>}
    <div class="choices" [style.--columns]="columns()">
      @for (option of options(); track option.value) {
        <label [class.on]="value() === option.value"><input type="radio" [name]="groupName" [checked]="value() === option.value"
          [disabled]="!!option.disabled" (change)="pick(option.value)" (blur)="onTouched()"/>
          <span>{{ option.label }}@if (option.note) {<small>{{ option.note }}</small>}</span></label>
      }
    </div>
    @if (error()) {<p class="error" role="alert">{{ error() }}</p>}
  </fieldset>`,
  styles: [`fieldset { margin: 0; padding: 0; border: 0; min-width: 0; } legend { font-weight: 500; margin-bottom: 8px; }
    .choices { display: grid; grid-template-columns: repeat(var(--columns), minmax(0,1fr)); gap: 12px; }
    label { display: flex; gap: 12px; align-items: flex-start; padding: 12px; border: 1px solid var(--color-border-control); border-radius: var(--radius-control); min-height: 44px; cursor: pointer; }
    label.on { border-color: var(--color-focus); background: var(--color-accent-soft); } input { margin-top: 3px; accent-color: var(--color-focus); }
    small { display: block; font-size: 12px; color: var(--color-text-secondary); margin-top: 4px; } .error { color: var(--color-danger); }
    @media(max-width:767px) { .choices { grid-template-columns: 1fr; } }`],
})
export class RadioGroupComponent<T = unknown> extends FieldValueAccessor<T> {
  readonly groupName = fieldId('pcw-choice'); readonly label = input<string | null>(null); readonly options = input<ChoiceOption<T>[]>([]);
  readonly columns = input(2); readonly disabled = input(false); readonly readonly = input(false); readonly error = input<string | null>(null);
  protected pick(value: T): void { if (this.disabled() || this.cvaDisabled() || this.readonly()) return; this.commit(value); this.onTouched(); }
}

@Component({
  selector: 'ea-chip-group', standalone: true, providers: [provideValueAccessor(() => ChipGroupComponent)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@for (option of options(); track option.value) {
    <button type="button" [class.on]="isOn(option.value)" [attr.aria-pressed]="isOn(option.value)" [disabled]="cvaDisabled() || option.disabled"
      (click)="pick(option.value)">{{ option.label }}@if (option.count != null) {<span>{{ nf(option.count) }}</span>}</button>
  }`,
  styles: [`:host { display: flex; gap: 8px; flex-wrap: wrap; } button { min-height: 44px; padding: 8px 12px; border: 1px solid var(--color-border-control);
    background: var(--color-surface); border-radius: var(--radius-control); font: 500 14px var(--font-ui); color: var(--color-text); cursor: pointer; }
    button.on { color: var(--color-accent-ink); border-color: var(--color-focus); background: var(--color-accent-soft); } span { margin-left: 8px; }`],
})
export class ChipGroupComponent<T = unknown> extends FieldValueAccessor<T | T[]> {
  readonly options = input<ChoiceOption<T>[]>([]); readonly multiple = input(false); protected readonly nf = nf;
  protected color(option: ChoiceOption<T>): string { return toneColor(option.tone); }
  protected isOn(value: T): boolean { return this.multiple() ? ((this.value() as T[]) || []).includes(value) : this.value() === value; }
  protected pick(value: T): void {
    if (this.cvaDisabled()) return;
    if (!this.multiple()) this.commit(value);
    else { const current = (this.value() as T[]) || []; this.commit(this.isOn(value) ? current.filter(v => v !== value) : [...current, value]); }
    this.onTouched();
  }
}

@Component({
  selector: 'ea-search-field', standalone: true, imports: [IconComponent], providers: [provideValueAccessor(() => SearchFieldComponent)],
  changeDetection: ChangeDetectionStrategy.OnPush, host: {'[style.width]': 'width()'},
  template: `@if(label()) { <label [for]="controlId">{{ label() }}</label> }
    <div class="search-box"><ea-icon name="search" [size]="18" color="var(--color-text-secondary)"/>
    <input [id]="controlId" type="search" [value]="value() ?? ''" [placeholder]="placeholder()" [disabled]="cvaDisabled()"
      [attr.aria-label]="label() || placeholder()" (input)="commit($any($event.target).value); searched.emit($any($event.target).value)" (blur)="onTouched()"/></div>`,
  styles: [`:host { display:flex; flex-direction:column; gap:8px; max-width:100%; } label { font:500 14px/20px var(--font-ui); }
    .search-box { display:flex; align-items:center; gap:8px; min-height:44px; padding:8px 12px; border:1px solid var(--color-border-control); border-radius:8px; background:var(--color-surface); }
    .search-box:focus-within { box-shadow:var(--ring-focus); } input:focus-visible { outline:none; }
    input { width:100%; min-width:0; border:0; outline:0; font:400 16px/24px var(--font-ui); background:transparent; color:var(--color-text); }`],
})
export class SearchFieldComponent extends FieldValueAccessor<string> {
  readonly controlId=fieldId('pcw-search');
  readonly placeholder = input('Search'); readonly label = input<string | null>(null); readonly width = input('280px'); readonly searched = output<string>();
}
