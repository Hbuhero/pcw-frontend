import {Directive, forwardRef, model, signal, Type} from '@angular/core';
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from '@angular/forms';

/**
 * Shared field box from components/forms/field.js: sunken glass, 14px radius, accent focus
 * ring, rose error state. Used by Input, Select and Textarea.
 */
export const FIELD_STYLES = `
  :host { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
  .label { font-size: 9.5px; font-weight: 700; letter-spacing: 1px; color: var(--text-4); text-transform: uppercase; }
  .req { color: var(--rose); }
  .box {
    display: flex; align-items: center; gap: 9px; padding: 11px 15px; border-radius: var(--r-nav);
    background: var(--glass-2); border: 1px solid var(--glass-border);
    transition: border-color .15s, box-shadow .15s;
  }
  .box.focus { border-color: color-mix(in oklab, var(--accent) 45%, transparent); box-shadow: var(--ring-focus); }
  .box.error { border-color: color-mix(in oklab, var(--rose) 55%, transparent); }
  .box.error.focus { box-shadow: 0 0 0 3px color-mix(in oklab, var(--rose) 14%, transparent); }
  .box.disabled { opacity: .5; }
  .text {
    flex: 1; min-width: 0; border: none; outline: none; background: transparent; padding: 0;
    font: 600 13px var(--font); color: var(--text-1);
  }
  .note { font-size: 11px; font-weight: 500; color: var(--text-3); line-height: 1.4; }
  .note.error { color: var(--rose); }
`;

/** Base ControlValueAccessor wiring a model() signal to Angular forms. */
@Directive()
export abstract class FieldValueAccessor<T> implements ControlValueAccessor {
  /** Two-way value: [(value)] or formControl / ngModel. */
  readonly value = model<T | null>(null);
  protected readonly cvaDisabled = signal(false);
  private onChange: (v: T | null) => void = () => {};
  protected onTouched: () => void = () => {};

  writeValue(v: T | null): void {
    this.value.set(v);
  }

  registerOnChange(fn: (v: T | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
  }

  protected commit(v: T | null): void {
    this.value.set(v);
    this.onChange(v);
  }
}

export function provideValueAccessor(type: () => Type<unknown>) {
  return {provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(type), multi: true};
}
