import {Component, EventEmitter, Input, Output, ViewChild} from '@angular/core';
import {ReferenceFormComponent, ReferenceRow} from '../../../../shared/components/reference';
import {OPERATOR_API} from '../../../../store/entities/operator/operator.graphql';

@Component({selector:'pcw-operator-form',standalone:true,imports:[ReferenceFormComponent],templateUrl:'./operator-form.component.html',styleUrl:'./operator-form.component.scss'})
export class OperatorFormComponent {
  @Input() record:ReferenceRow|null=null; @Input() busy=false; @Input() readOnly=false; @Input() error:string|null=null;
  @Output() save=new EventEmitter<Record<string,unknown>>(); @Output() cancel=new EventEmitter<void>();
  @ViewChild(ReferenceFormComponent) private editor?:ReferenceFormComponent;
  protected readonly spec=OPERATOR_API;
  isDirty():boolean{return this.editor?.isDirty()||false;}
}
