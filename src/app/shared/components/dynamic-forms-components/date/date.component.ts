import { Component, OnInit, ChangeDetectionStrategy, Input, EventEmitter, Output, forwardRef, OnChanges } from '@angular/core';
import { AbstractControl, ControlValueAccessor, UntypedFormControl, UntypedFormGroup, NG_VALUE_ACCESSOR } from '@angular/forms';
import { FieldConfig } from '../field.interface';
@Component({
    selector: 'app-date',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => DateComponent),
            multi: true
        }
    ],
    template: `
    @if (field) {
      @if (visible) {
        <label class="ea-field" [formGroup]="group">
      @if (field.label) {
        <span class="ea-field-label">{{ field.label }}@if (field | fieldRequired: group) {<span class="req"> *</span>}</span>
      }
          <span class="ea-field-box" [class.error]="!!(field | fieldError: group)">
            @if (field?.icon) { <mat-icon [svgIcon]="field.icon" style="width:14px;height:14px;color:var(--text-4)"/> }
            <input
              class="ea-field-text"
              (dateChange)="fieldChange($event.value)"
              (click)="picker.open()"
              [matDatepicker]="picker"
              [matDatepickerFilter]="field.pickerDateFilters"
              [formControlName]="field.key || null"
              [placeholder]="field.placeholder || 'Choose a date'"
              [min]="field.minDate || null"
              [max]="field.maxDate || null"
              readonly>
            <mat-datepicker-toggle [for]="picker">
              <mat-icon svgIcon="cal" matDatepickerToggleIcon style="width:15px;height:15px;color:var(--text-3)"/>
            </mat-datepicker-toggle>
            <mat-datepicker #picker></mat-datepicker>
          </span>
      @if ((field | fieldError: group) || field.hint) {
        <span class="ea-field-note" [class.error]="!!(field | fieldError: group)">
          <span>{{ (field | fieldError: group) || field.hint }}</span>
          @if (field?.showCounter && field.key) {
            <span>{{ group?.get(field.key)?.value?.length || 0 }} / {{ field?.maxLength }}</span>
          }
        </span>
      }
        </label>
      }
    }
    `,
    // host: {'class': 'col-md-6'},
    styles: [],
    standalone: false
})
export class DateComponent implements OnInit, ControlValueAccessor, OnChanges {
  @Input() field?: FieldConfig;
  @Input() group: UntypedFormGroup = new UntypedFormGroup({});
  @Output() fieldValue = new EventEmitter();
  visible = true;
  value: any;
  disabled = false;
  onChange: any = () => { };
  onTouched: any = () => { };


  settingValue($event: any): void {
    this.value = $event;
    this.onChange(this.value);
  }
  // @HostBinding('class') rowClass = 'col-md-6';
  constructor() {

  }

  writeValue(value: any): void {
    if (value !== undefined) {
      this.fieldChange(value);
    }
  }

  registerOnChange(onChange: any): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: any): void {
    this.onTouched = onTouched;
  }

  setDisabledState?(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }
  ngOnInit() {

    //
    this.group.addControl(this.field?.key || 'id', new UntypedFormControl('', []));
    //  this.rowClass = this.field.rowClass === 'large' ? 'col-md-12' : 'col-md-6';
  }

  ngOnChanges() {
    if (this.field?.disabled) {
      if (this.field.key) this.group.controls[this.field.key].disable();
    }
  }
  fieldChange(value: any) {
    this.settingValue(value);
    this.fieldValue.emit({ value, field: this.field, object: {} });
  }
  // addEvent(type: string, event: MatDatepickerInputEvent<Date>) {
  //   this.events.push(`${type}: ${event.value}`);
  // }
}
