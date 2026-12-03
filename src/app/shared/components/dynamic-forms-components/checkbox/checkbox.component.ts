import { Component, OnInit, HostBinding, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { AbstractControl, FormControl, UntypedFormGroup } from '@angular/forms';
import { FieldConfig } from '../field.interface';
@Component({
    selector: 'app-checkbox',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
  @if (field) {
    <div class="ea-field" [formGroup]="group">
      <mat-checkbox [formControlName]="field?.key || null" (change)="toggleCheckbox({checked: $event.checked})">{{ field.label }}</mat-checkbox>
      @if (field.hint) { <small class="check-hint">{{ field.hint }}</small> }
    </div>
  }
  `,
    // host: {'class': 'col-md-6'},
    styles: [`.check-hint { display: block; margin: -4px 0 8px 40px; font-size: 12px; color: var(--color-text-secondary); }`],
    standalone: false
})
export class CheckboxComponent implements OnInit {
  field?: FieldConfig;
  group: UntypedFormGroup = new UntypedFormGroup({});
  // @HostBinding('class') rowClass = 'col-md-6';
  @Output() fieldValue = new EventEmitter();
  constructor() {

  }
  ngOnInit() {
    //  this.rowClass = this.field.rowClass === 'large' ? 'col-md-12' : 'col-md-6';
  }

  toggleCheckbox(event: any) {
    this.fieldValue.emit({ value: event.checked, field: this.field });
  }
}
