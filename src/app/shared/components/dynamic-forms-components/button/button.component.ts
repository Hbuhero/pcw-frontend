import { Component, OnInit, HostBinding, Output, EventEmitter, ChangeDetectionStrategy, Input, OnChanges, SimpleChanges } from '@angular/core';
import { UntypedFormGroup } from '@angular/forms';
import { FieldConfig } from '../field.interface';
import {fadeIn} from "../../../animations/basic-animation";
@Component({
    selector: 'app-button',
    template: `
    <div class="form-actions" [formGroup]="group">
      <app-save-area
        [bordered]="false"
        [showCancel]="showCancel"
        [cancelText]="cancelText"
        [saveText]="field?.label || saveText"
        [savingData]="loading"
        [loadingMessage]="loadingMessage"
        [saveDisabled]="!!group?.invalid"
        [confirmFirst]="confirmFirst"
        [confirmText]="confirmMessage || 'Submit this form?'"
        [isSubmit]="true"
        (cancel)="closeForm()"/>
    </div>
  `,
    styles: [`.form-actions { padding-top: 6px; } .form-actions app-save-area { padding: 0; min-height: 0; }`],
    animations: [fadeIn],
    standalone: false
})
export class ButtonComponent implements OnInit {
  @Input() field?: FieldConfig;
  @Input() group: UntypedFormGroup = new UntypedFormGroup({});
  @Input() loading = false;
  @Input() showCancel = false;
  @Input() loadingMessage = 'Saving…';
  @Input() confirmFirst = false;
  @Input() hideSave = false;
  @Input() confirmMessage = '';
  @Input() cancelText = 'Cancel';
  @Input() saveText = 'Save';
  @Output() cancelForm = new EventEmitter();
  constructor() {}

  ngOnInit() {

  }
  closeForm() {
    this.cancelForm.emit();
  }
}
