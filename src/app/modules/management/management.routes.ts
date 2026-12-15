import { Routes } from '@angular/router';
import { permissionGuard } from '../../guards/permission.guard';

/** The Management group. Routes with `data.menu` appear in the side bar. */
export const MANAGEMENT_ROUTES: Routes = [
    { 
        path: 'equipment/:id', 
        loadComponent: () => import('./equipment/specific-equipment/specific-equipment.component').then(m => m.SpecificEquipmentComponent), 
        canActivate: [permissionGuard], 
        title: 'Equipment · Portico', 
        data: { 
            title: 'Equipment', 
            navKey: 'equipment', 
            permission: 'can_view_equipments' 
        } 
    },
    { 
        path: 'equipment', 
        loadComponent: () => import('./equipment/equipment.component').then(m => m.EquipmentComponent), 
        canActivate: [permissionGuard], 
        title: 'Equipment · Portico', 
        data: { 
            menu: { title: 'Equipment', icon: 'cpu', iconType: 'SVG' }, 
            navKey: 'equipment', 
            permission: 'can_view_equipments' 
        } 
    },
    { 
        path: 'customers/:id', 
        loadComponent: () => import('./customer/specific-customer/specific-customer.component').then(m => m.SpecificCustomerComponent), 
        canActivate: [permissionGuard], 
        title: 'Customer · Portico', 
        data: { 
            title: 'Customer', 
            navKey: 'customers', 
            permission: 'can_view_customers' 
        } 
    },
    { 
        path: 'customers', 
        loadComponent: () => import('./customer/customer.component').then(m => m.CustomerComponent), 
        canActivate: [permissionGuard], 
        title: 'Customers · Portico', 
        data: { 
            menu: { title: 'Customers', icon: 'users', iconType: 'SVG' }, 
        title: 'Customers', navKey: 'customers', 
        permission: 'can_view_customers' } 
    },
    { 
        path: 'operators/:id', 
        loadComponent: () => import('./operator/specific-operator/specific-operator.component').then(m => m.SpecificOperatorComponent), 
        canActivate: [permissionGuard], 
        title: 'Operator · Portico', 
        data: { 
            title: 'Operator', 
            navKey: 'operators', 
            permission: 'can_view_operators' 
        } 
    },
    { 
        path: 'operators', 
        loadComponent: () => import('./operator/operator.component').then(m => m.OperatorComponent), 
        canActivate: [permissionGuard], 
        title: 'Operators · Portico', 
        data: { 
            menu: { 
                title: 'Operators', 
                icon: 'hardhat', 
                iconType: 'SVG' 
            }, 
            title: 'Operators', 
            navKey: 'operators', 
            permission: 'can_view_operators' 
        } 
    } 
];
