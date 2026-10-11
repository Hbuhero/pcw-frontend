import { Component, OnInit, HostBinding, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { AbstractControl, FormControl, UntypedFormGroup } from '@angular/forms';
import { FieldConfig } from '../field.interface';
@Component({
    selector: 'app-checkbox',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
  @if (field) {
    <div class="ea-field" [formGroup]="group">
      <ea-checkbox [formControlName]="field?.key || null" [label]="field.label" [sub]="field.hint || null"
                   (changed)="toggleCheckbox({checked: $event})"/>
    </div>
  }
  `,
    // host: {'class': 'col-md-6'},
    styles: [],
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
