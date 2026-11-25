import {ChangeDetectionStrategy, Component, Input, OnChanges, Output, EventEmitter, SimpleChanges} from '@angular/core';
import {CommonModule} from '@angular/common';
import {UntypedFormControl, UntypedFormGroup, ValidatorFn, Validators} from '@angular/forms';
import {SharedModule} from '../../shared/shared.module';
import {FieldConfig, FieldType} from '../../shared/components/dynamic-forms-components/field.interface';
import {ReferenceApi} from './reference-api.model';
import {ReferenceRow} from './reference-store.service';

@Component({
  selector: 'pcw-reference-form', standalone: true, imports: [CommonModule, SharedModule],
  templateUrl: './reference-form.component.html', styleUrl: './reference-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReferenceFormComponent implements OnChanges {
  @Input({required: true}) spec!: ReferenceApi<unknown>;
  @Input() record: ReferenceRow | null = null;
  @Input() busy = false;
  @Input() error: string | null = null;
  @Input() readOnly = false;
  @Output() save = new EventEmitter<Record<string, unknown>>();
  @Output() cancel = new EventEmitter<void>();
  fields: FieldConfig[] = [];
  form = new UntypedFormGroup({});

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.spec || !('spec' in changes || 'record' in changes || 'readOnly' in changes)) return;
    this.fields = this.spec.definition.fields.map(field => ({
      type: field.kind === 'textarea' ? FieldType.textarea : FieldType.input,
      key: field.key, label: field.label, hint: field.hint,
      inputType: field.kind === 'email' ? 'email' : 'text',
      readonly: this.readOnly || (!!field.immutable && !!this.record),
      required: !!field.required,
      validations: field.required ? [{name: 'required', validator: Validators.required, message: `${field.label} is required.`}] : [],
    } as FieldConfig));
    const controls: Record<string, UntypedFormControl> = {};
    for (const field of this.fields) {
      const validation: ValidatorFn[] = [];
      if (field.required) validation.push(Validators.required);
      if (field.key === 'email') validation.push(Validators.email);
      if (field.key === 'dailyRate') validation.push(Validators.pattern(/^\d{1,10}(?:\.\d{1,2})?$/));
      controls[field.key!] = new UntypedFormControl(this.record?.[field.key!] ?? (field.key === 'currency' ? 'TZS' : ''), validation);
    }
    this.form = new UntypedFormGroup(controls);
  }

  isDirty(): boolean { return this.form.dirty; }
  submit(): void {
    if (this.readOnly || this.busy) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.save.emit(this.form.getRawValue());
  }
}
