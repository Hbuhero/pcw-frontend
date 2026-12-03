import {Component, EventEmitter, Input, Output, ViewChild} from '@angular/core';
import {ReferenceFormComponent, ReferenceRow} from '../../../../shared/components/reference';
import {CUSTOMER_API} from '../../../../store/entities/customer/customer.graphql';

@Component({
  selector: 'pcw-customer-form',
  standalone: true,
  imports: [ReferenceFormComponent],
  templateUrl: './customer-form.component.html',
  styleUrl: './customer-form.component.scss'
})
export class CustomerFormComponent {
  @Input() record: ReferenceRow | null = null;
  @Input() busy = false;
  @Input() readOnly = false;
  @Input() error: string | null = null;
  @Output() save = new EventEmitter<Record<string, unknown>>();
  @Output() cancel = new EventEmitter<void>();
  @ViewChild(ReferenceFormComponent) private editor?: ReferenceFormComponent;
  protected readonly spec = CUSTOMER_API;

  isDirty(): boolean {
    return this.editor?.isDirty() || false;
  }
}
