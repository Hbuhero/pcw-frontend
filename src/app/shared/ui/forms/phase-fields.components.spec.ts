import {Component} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {FormControl, ReactiveFormsModule} from '@angular/forms';
import {DecimalHoursFieldComponent, EntityPickerComponent, decimalHoursError} from './phase-fields.components';
import {SelectOption} from './forms.components';

@Component({
  standalone: true, imports: [ReactiveFormsModule, DecimalHoursFieldComponent],
  template: `<pcw-decimal-hours-field label="Actual worked hours" [required]="true" [formControl]="hours"/>`,
})
class HoursHost { hours = new FormControl('', {nonNullable: true}); }

@Component({
  standalone: true, imports: [ReactiveFormsModule, EntityPickerComponent],
  template: `<pcw-entity-picker kind="equipment" [contextKey]="context" [options]="options" [formControl]="selection"/>`,
})
class PickerHost {
  context = 'today';
  options: SelectOption<string>[] = [{value: 'exc-1', label: 'EXC-1 · Excavator', disabled: false},
    {value: 'rol-2', label: 'ROL-2 · Roller', disabled: false}];
  selection = new FormControl<string | null>('exc-1');
}

describe('P1 field primitives', () => {
  it('keeps blank, zero and malformed hours distinct', () => {
    expect(decimalHoursError('', false)).toBeNull();
    expect(decimalHoursError('', true)).toBe('Enter hours.');
    expect(decimalHoursError('0', true)).toBeNull();
    expect(decimalHoursError('7.50', true)).toBeNull();
    expect(decimalHoursError('-1', true)).not.toBeNull();
    expect(decimalHoursError('1.234', true)).not.toBeNull();
  });

  it('validates the control without converting what the user entered', () => {
    const fixture = TestBed.createComponent(HoursHost); fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    expect(fixture.componentInstance.hours.invalid).toBeTrue();
    input.value = '0'; input.dispatchEvent(new Event('input')); fixture.detectChanges();
    expect(fixture.componentInstance.hours.value).toBe('0');
    expect(fixture.componentInstance.hours.valid).toBeTrue();
    input.value = '-2'; input.dispatchEvent(new Event('input')); fixture.detectChanges();
    expect(fixture.componentInstance.hours.value).toBe('-2');
    expect(fixture.componentInstance.hours.invalid).toBeTrue();
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('clears a selected ID when its context changes', () => {
    const fixture = TestBed.createComponent(PickerHost); fixture.detectChanges();
    expect(fixture.componentInstance.selection.value).toBe('exc-1');
    fixture.componentInstance.context = 'next-week'; fixture.detectChanges();
    expect(fixture.componentInstance.selection.value).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('context changed');
  });

  it('clears a selected ID when that supplied choice becomes unavailable', () => {
    const fixture = TestBed.createComponent(PickerHost); fixture.detectChanges();
    fixture.componentInstance.options = [{value: 'exc-1', label: 'EXC-1', disabled: true, note: 'Under repair'}];
    fixture.detectChanges();
    expect(fixture.componentInstance.selection.value).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Under repair');
  });
});
