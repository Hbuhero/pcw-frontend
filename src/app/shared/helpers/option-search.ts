import {computed, DestroyRef, inject, Signal} from '@angular/core';
import {takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop';
import {FormControl} from '@angular/forms';
import {debounceTime, distinctUntilChanged} from 'rxjs';
import {SelectOption} from '../interfaces/data.interfaces';

export interface OptionSearch<T> {
  /** Bind to `<app-select-search [formControl]="x.control"/>` inside the mat-select. */
  readonly control: FormControl<string>;
  /** The options to render: filtered by the term, always keeping the selected ones. */
  readonly options: Signal<SelectOption<T>[]>;
}

/**
 * The state behind a searchable mat-select (NCC's ngx-mat-select-search pattern):
 *
 * ```ts
 * protected readonly customers = optionSearch(() => this.customerOptions(), {
 *   selected: () => this.form.controls.customerUid.value, remote: term => this.repository.searchCustomers(term),
 * });
 * ```
 * ```html
 * <mat-select formControlName="customerUid">
 *   <mat-option><app-select-search [formControl]="customers.control"/></mat-option>
 *   @for (o of customers.options(); track o.value) { <mat-option [value]="o.value">{{ o.label }}</mat-option> }
 * </mat-select>
 * ```
 * The list is filtered by label as the person types. `remote` also asks the server (debounced), for
 * lists that are only a first page. The selected option is never filtered away: mat-select shows a
 * value's label only while its option exists. Call in an injection context.
 */
export function optionSearch<T>(source: () => SelectOption<T>[], opts: {
  selected?: () => T | T[] | null | undefined;
  remote?: (term: string) => unknown;
  debounceMs?: number;
} = {}): OptionSearch<T> {
  const control = new FormControl('', {nonNullable: true});
  const term = toSignal(control.valueChanges, {initialValue: ''});
  if (opts.remote) {
    const remote = opts.remote;
    control.valueChanges.pipe(debounceTime(opts.debounceMs ?? 300), distinctUntilChanged(), takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(value => remote(value.trim()));
  }
  const options = computed(() => {
    const all = source();
    const needle = term().trim().toLowerCase();
    if (!needle) return all;
    const chosen = opts.selected?.();
    const keep = new Set<unknown>(Array.isArray(chosen) ? chosen : chosen === null || chosen === undefined ? [] : [chosen]);
    return all.filter(o => keep.has(o.value) || `${o.label} ${o.note ?? ''}`.toLowerCase().includes(needle));
  });
  return {control, options};
}
