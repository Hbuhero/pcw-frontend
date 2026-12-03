import {Component} from '@angular/core';
import {ReferenceWorkspaceComponent} from '../../../shared/components/reference/reference-workspace/reference-workspace.component';
import {OPERATOR_API} from '../../../store/entities/operator/operator.graphql';

@Component({selector:'pcw-operator-catalogue',standalone:true,imports:[ReferenceWorkspaceComponent],templateUrl:'./operator.component.html',styleUrl:'./operator.component.scss'})
export class OperatorCatalogueComponent {protected readonly spec=OPERATOR_API;}
