import {Component, inject} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {ReferenceDetailComponent} from '../../../../shared/components/reference/reference-detail/reference-detail.component';
import {CUSTOMER_API} from '../../../../store/entities/customer/customer.graphql';

@Component({selector:'pcw-specific-customer',standalone:true,imports:[ReferenceDetailComponent],templateUrl:'./specific-customer.component.html',styleUrl:'./specific-customer.component.scss'})
export class SpecificCustomerComponent {protected readonly uid=inject(ActivatedRoute).snapshot.paramMap.get('id')||'';protected readonly spec=CUSTOMER_API;}
