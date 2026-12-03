import {Component, inject} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {ReferenceDetailComponent} from '../../../../shared/components/reference/reference-detail/reference-detail.component';
import {EQUIPMENT_API} from '../../../../store/entities/equipment/equipment.graphql';

@Component({selector:'pcw-specific-equipment',standalone:true,imports:[ReferenceDetailComponent],templateUrl:'./specific-equipment.component.html',styleUrl:'./specific-equipment.component.scss'})
export class SpecificEquipmentComponent {protected readonly uid=inject(ActivatedRoute).snapshot.paramMap.get('id')||'';protected readonly spec=EQUIPMENT_API;}
