import {ChangeDetectionStrategy, Component, Input, OnInit} from '@angular/core';
import {UntypedFormGroup} from '@angular/forms';
import {FieldConfig} from '../field.interface';

@Component({
    selector: 'app-textarea',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
      @if (field) {
        <label class="ea-field" [formGroup]="group">
      @if (field.label) {
        <span class="ea-field-label">{{ field.label }}@if (field | fieldRequired: group) {<span class="req"> *</span>}</span>
      }
          <span class="ea-field-box area" [class.error]="!!(field | fieldError: group)">
            <textarea class="ea-field-text" [rows]="field?.rows || 4" [formControlName]="field.key || null"
                      [placeholder]="field.placeholder || ''" [readOnly]="field.readonly"
                      [attr.maxlength]="field.maxLength || null"></textarea>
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
    `,
    // host: {'class': 'col-md-6'},
    styles: [],
    standalone: false
})
export class TextareaComponent implements OnInit {
  @Input() field?: FieldConfig;
  @Input() group: UntypedFormGroup = new UntypedFormGroup({});

  // @HostBinding('class') rowClass = 'col-md-6';
  constructor() {

  }
  ngOnInit() {


    //  this.rowClass = this.field.rowClass === 'large' ? 'col-md-12' : 'col-md-6';
  }
}
