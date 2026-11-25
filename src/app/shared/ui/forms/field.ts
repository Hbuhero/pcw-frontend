import {Directive, forwardRef, model, signal, Type} from '@angular/core';
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from '@angular/forms';

let fieldSequence = 0;
export function fieldId(prefix = 'pcw-field'): string { return prefix + '-' + ++fieldSequence; }

/** Shared component-owned field geometry; colors and dimensions come from contract tokens. */
export const FIELD_STYLES = `
  :host, .wrap { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .label { font: 500 14px/20px var(--font-ui); color: var(--color-text); }
  .req { color: var(--color-danger); }
  .box { display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 9px 12px;
    border-radius: var(--radius-control); background: var(--color-surface); border: 1px solid var(--color-border-control);
    transition: border-color var(--duration-fast); }
  .box:focus-within { border-color: var(--color-focus); box-shadow: var(--ring-focus); }
  .box.error { border-color: var(--color-danger); }
  .box.disabled { background: var(--color-disabled); color: var(--color-text-muted); }
  .box.readonly { background: var(--color-surface-subtle); }
  .text { flex: 1; min-width: 0; width: 100%; border: 0; outline: none; background: transparent; padding: 0;
    font: 400 16px/24px var(--font-ui); color: var(--color-text); }
  .text:focus-visible { outline: none; }
  .note { font: 400 12px/18px var(--font-ui); color: var(--color-text-secondary); overflow-wrap: anywhere; }
  .note.error { font-size: 14px; line-height: 22px; color: var(--color-danger); }
`;
@Directive()
export abstract class FieldValueAccessor<T> implements ControlValueAccessor {
  readonly value = model<T | null>(null);
  protected readonly cvaDisabled = signal(false);
  private onChange: (value: T | null) => void = () => {};
  protected onTouched: () => void = () => {};
  writeValue(value: T | null): void { this.value.set(value); }
  registerOnChange(fn: (value: T | null) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }
  setDisabledState(disabled: boolean): void { this.cvaDisabled.set(disabled); }
  protected commit(value: T | null): void { this.value.set(value); this.onChange(value); }
}
export function provideValueAccessor(type: () => Type<unknown>) {
  return {provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(type), multi: true};
}
