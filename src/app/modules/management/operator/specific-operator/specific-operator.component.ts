import {Component, inject} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {ReferenceDetailComponent} from '../../../../shared/components/reference/reference-detail/reference-detail.component';
import {OPERATOR_API} from '../../../../store/entities/operator/operator.graphql';

@Component({selector:'pcw-specific-operator',standalone:true,imports:[ReferenceDetailComponent],templateUrl:'./specific-operator.component.html',styleUrl:'./specific-operator.component.scss'})
export class SpecificOperatorComponent {protected readonly uid=inject(ActivatedRoute).snapshot.paramMap.get('id')||'';protected readonly spec=OPERATOR_API;}
