import {Component} from '@angular/core';
import {ReferenceWorkspaceComponent} from '../../../shared/components/reference/reference-workspace/reference-workspace.component';
import {CUSTOMER_API} from '../../../store/entities/customer/customer.graphql';

@Component({selector:'pcw-customer',standalone:true,imports:[ReferenceWorkspaceComponent],templateUrl:'./customer.component.html',styleUrl:'./customer.component.scss'})
export class CustomerComponent {protected readonly spec=CUSTOMER_API;}
