import {Routes} from '@angular/router';
import {permissionGuard} from '../../guards/permission.guard';

/** The Management group. Routes with `data.menu` appear in the side bar. */
export const MANAGEMENT_ROUTES: Routes = [
    {path:'invoices',loadComponent:()=>import('../operations/planned-workspace/planned-workspace.component').then(module=>module.PlannedWorkspaceComponent),title:'Invoices · Portico',data:{menu:{title:'Invoices',icon:'wallet',iconType:'SVG'},title:'Invoices',navKey:'invoices',planned:'invoices'}},
    {path:'equipment/:id',loadComponent:()=>import('./equipment/specific-equipment/specific-equipment.component').then(m=>m.SpecificEquipmentComponent),canActivate:[permissionGuard],title:'Equipment · Portico',data:{title:'Equipment',navKey:'equipment',permission:'can_view_equipments'}},
    {path:'equipment',loadComponent:()=>import('./equipment/equipment.component').then(m=>m.EquipmentCatalogueComponent),canActivate:[permissionGuard],title:'Equipments · Portico',data:{menu:{title:'Equipments',icon:'cpu',iconType:'SVG'},title:'Equipments',navKey:'equipment',permission:'can_view_equipments'}},
    {path:'customers/:id',loadComponent:()=>import('./customer/specific-customer/specific-customer.component').then(m=>m.SpecificCustomerComponent),canActivate:[permissionGuard],title:'Customer · Portico',data:{title:'Customer',navKey:'customers',permission:'can_view_customers'}},
    {path:'customers',loadComponent:()=>import('./customer/customer.component').then(m=>m.CustomerComponent),canActivate:[permissionGuard],title:'Customer · Portico',data:{menu:{title:'Customer',icon:'users',iconType:'SVG'},title:'Customer',navKey:'customers',permission:'can_view_customers'}},
    {path:'operators/:id',loadComponent:()=>import('./operator/specific-operator/specific-operator.component').then(m=>m.SpecificOperatorComponent),canActivate:[permissionGuard],title:'Operator · Portico',data:{title:'Operator',navKey:'operators',permission:'can_view_operators'}},
    {path:'operators',loadComponent:()=>import('./operator/operator.component').then(m=>m.OperatorCatalogueComponent),canActivate:[permissionGuard],title:'Operators · Portico',data:{menu:{title:'Operators',icon:'user',iconType:'SVG'},title:'Operators',navKey:'operators',permission:'can_view_operators'}},
];
