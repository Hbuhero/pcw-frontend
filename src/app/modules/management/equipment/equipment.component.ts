import {Component} from '@angular/core';
import {ReferenceWorkspaceComponent} from '../../../shared/components/reference/reference-workspace/reference-workspace.component';
import {EQUIPMENT_API} from '../../../store/entities/equipment/equipment.graphql';

@Component({
  selector: 'pcw-equipment-catalogue',
  standalone: true,
  imports: [ReferenceWorkspaceComponent],
  templateUrl: './equipment.component.html',
  styleUrl: './equipment.component.scss'
})
export class EquipmentCatalogueComponent {
  protected readonly spec = EQUIPMENT_API;
}
