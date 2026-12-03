import {
  Component,
  OnInit,
  EventEmitter,
  Output,
  ChangeDetectionStrategy,
  Input,
  forwardRef,
  OnChanges,
} from '@angular/core';
import {
  UntypedFormGroup,
  NG_VALUE_ACCESSOR,
  ControlValueAccessor,
  UntypedFormControl,
} from '@angular/forms';
import { FieldConfig, FieldType } from '../field.interface';
@Component({
    selector: 'app-input',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => InputComponent),
            multi: true,
        },
    ],
    template: `
    @if (field) {
      @if (field.inputType == 'hidden') {
        <input type="hidden" [formControl]="$any(group.get(field.key))">
      } @else {
        <label class="ea-field" [formGroup]="group">
      @if (field.label) {
        <span class="ea-field-label">{{ field.label }}@if (field | fieldRequired: group) {<span class="req"> *</span>}</span>
      }
          <span class="ea-field-box" [class.error]="!!(field | fieldError: group)">
            @if (field?.icon) { <mat-icon [svgIcon]="field.icon" style="width:14px;height:14px;color:var(--text-4)"/> }
            @if (field?.inputPrefix) { <span class="ea-field-prefix">{{ field.inputPrefix }}</span> }
            <input
              class="ea-field-text"
              (input)="fieldChange($event)"
              [formControlName]="field.key || null"
              [mask]="field?.mask"
              [maxLength]="field.maxLength || 10000"
              [placeholder]="field.placeholder || ''"
              [readonly]="field.readonly"
              [showMaskTyped]="field?.showInputMask"
              [type]="field?.inputType ?? 'text'"/>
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
export class InputComponent implements OnInit, ControlValueAccessor, OnChanges {
  @Input() field!: FieldConfig;
  @Input() group: UntypedFormGroup = new UntypedFormGroup({});
  @Output() fieldValue = new EventEmitter();
  value: any;
  disabled = false;
  onChange: any = () => { };
  onTouched: any = () => { };

  settingValue($event: any): void {
    this.value = $event;
    // if(this.field.key){
    //   this.group.controls[this.field.key].setValue(this.value)
    // }
    this.onChange(this.value);
  }

  // @HostBinding('class') rowClass = 'col-md-6';
  constructor() { }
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
    // Reuse a caller's control and its validators instead of replacing it.
    const key = this.field?.key || 'id';
    if (!this.group.contains(key)) this.group.addControl(key, new UntypedFormControl('', []));
    //  this.rowClass = this.field.rowClass === 'large' ? 'col-md-12' : 'col-md-6';
  }

  ngOnChanges() {

    if (this.field?.disabled) this.group.get(this.field.key as string)?.disable();
  }

  fieldChange(v: any = null) {
    let value = v?.target?.value;
    // if (this.field.inputType == 'number') {
    //   value = parseFloat(value.replace(/,/g, ''));
    // }
    // if (this.field.key) this.group.controls[this.field.key].setValue(value);
    this.settingValue(value);
    let formatedValue = value;
    if (this.field.type == FieldType.input && this.field.inputType == 'number') {
      formatedValue = parseFloat(value?.replace(/,/g, ''));
    }
    this.fieldValue.emit({ value: formatedValue, field: this.field, object: {} });
  }
}
