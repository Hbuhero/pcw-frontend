import {inject} from '@angular/core';
import {CanActivateFn, Routes} from '@angular/router';
import {AfterLoginGuard} from './guards/after-login.guard';
import {PcwShellComponent} from './layout/pcw-shell/pcw-shell.component';
import {NotAllowedComponent} from './layout/not-allowed/not-allowed.component';
import {NotFoundComponent} from './layout/not-found/not-found.component';
import {permissionGuard, restrictedSessionGuard} from './guards/permission.guard';
import {developmentGuard} from './layout/pcw-role';
import {AccessService} from './services/access.service';
import {backofficeGuard, operationsGuard} from './layout/landing.guards';

/** Detail renders its own access-denied state without exposing rental data. */
const rentalDetailGuard: CanActivateFn = async () => {
  await inject(AccessService).ensureLoaded();
  return true;
};

function children(): Routes {
  return [
    {path:'',pathMatch:'full',redirectTo:'dashboard'},
    {path:'overview',pathMatch:'full',redirectTo:'dashboard'},
    {path:'work-log',pathMatch:'full',redirectTo:'work-logs'},
    {path:'dashboard',loadComponent:()=>import('./modules/operations/dashboard/dashboard.component').then(module=>module.DashboardComponent),title:'Dashboard · Portico',data:{title:'Dashboard',navKey:'dashboard'}},
    {path:'rentals/:id',loadComponent:()=>import('./modules/operations/rental/specific-rental/specific-rental.component').then(module=>module.SpecificRentalComponent),canActivate:[rentalDetailGuard],title:'Rental · Portico',data:{title:'Rental',navKey:'rentals',permission:'can_view_rentals'}},
    {path:'rentals',loadComponent:()=>import('./modules/operations/rental/rental.component').then(module=>module.RentalComponent),canActivate:[permissionGuard],title:'Rentals · Portico',data:{title:'Rentals',navKey:'rentals',permission:'can_view_rentals'}},
    {path:'work-logs/table',pathMatch:'full',redirectTo:'work-logs'},
    {path:'work-logs',loadComponent:()=>import('./modules/operations/work-log/work-log.component').then(module=>module.WorkLogComponent),canActivate:[permissionGuard],
      canDeactivate:[(component:{canLeave:()=>Promise<boolean>})=>component.canLeave()],title:'Work Log · Portico',data:{title:'Work Log',navKey:'work-logs',permission:'can_view_workdays'}},
    {path:'breakdowns/:id',loadComponent:()=>import('./modules/operations/breakdown/specific-breakdown/specific-breakdown.component').then(module=>module.SpecificBreakdownComponent),canActivate:[rentalDetailGuard],title:'Breakdown · Portico',data:{title:'Breakdown',navKey:'breakdowns',permission:'can_view_breakdowns'}},
    {path:'breakdowns',loadComponent:()=>import('./modules/operations/breakdown/breakdown.component').then(module=>module.BreakdownComponent),canActivate:[permissionGuard],title:'Breakdowns · Portico',data:{title:'Breakdowns',navKey:'breakdowns',permission:'can_view_breakdowns'}},
    {path:'maintenance/:id',loadComponent:()=>import('./modules/operations/maintenance/specific-maintenance/specific-maintenance.component').then(module=>module.SpecificMaintenanceComponent),canActivate:[rentalDetailGuard],title:'Maintenance task · Portico',data:{title:'Maintenance task',navKey:'maintenance',permission:'can_view_maintenance'}},
    {path:'maintenance',loadComponent:()=>import('./modules/operations/maintenance/maintenance.component').then(module=>module.MaintenanceComponent),canActivate:[permissionGuard],title:'Maintenance · Portico',data:{title:'Maintenance',navKey:'maintenance',permission:'can_view_maintenance'}},
    {path:'invoices',loadComponent:()=>import('./modules/operations/planned-workspace/planned-workspace.component').then(module=>module.PlannedWorkspaceComponent),title:'Invoices · Portico',data:{title:'Invoices',navKey:'invoices',planned:'invoices'}},
    {path:'equipment/:id',loadComponent:()=>import('./modules/management/equipment/specific-equipment/specific-equipment.component').then(m=>m.SpecificEquipmentComponent),canActivate:[permissionGuard],title:'Equipment · Portico',data:{title:'Equipment',navKey:'equipment',permission:'can_view_equipments'}},
    {path:'equipment',loadComponent:()=>import('./modules/management/equipment/equipment.component').then(m=>m.EquipmentCatalogueComponent),canActivate:[permissionGuard],title:'Equipments · Portico',data:{title:'Equipments',navKey:'equipment',permission:'can_view_equipments'}},
    {path:'customers/:id',loadComponent:()=>import('./modules/management/customer/specific-customer/specific-customer.component').then(m=>m.SpecificCustomerComponent),canActivate:[permissionGuard],title:'Customer · Portico',data:{title:'Customer',navKey:'customers',permission:'can_view_customers'}},
    {path:'customers',loadComponent:()=>import('./modules/management/customer/customer.component').then(m=>m.CustomerComponent),canActivate:[permissionGuard],title:'Customer · Portico',data:{title:'Customer',navKey:'customers',permission:'can_view_customers'}},
    {path:'operators/:id',loadComponent:()=>import('./modules/management/operator/specific-operator/specific-operator.component').then(m=>m.SpecificOperatorComponent),canActivate:[permissionGuard],title:'Operator · Portico',data:{title:'Operator',navKey:'operators',permission:'can_view_operators'}},
    {path:'operators',loadComponent:()=>import('./modules/management/operator/operator.component').then(m=>m.OperatorCatalogueComponent),canActivate:[permissionGuard],title:'Operators · Portico',data:{title:'Operators',navKey:'operators',permission:'can_view_operators'}},
    // Administration. Paths under admin/ match the deep links the backend writes into notifications
    // (apps/notifications/routes.py), so a link in an email opens the right screen.
    {path:'admin/profile',loadChildren:()=>import('./modules/account/account.routes').then(m=>m.ACCOUNT_ROUTES)},
    {path:'profile',pathMatch:'full',redirectTo:'admin/profile'},
    {path:'admin/notifications',loadComponent:()=>import('./modules/account/notifications/notifications.component').then(m=>m.NotificationsComponent),
      title:'Notifications · Portico',data:{title:'Notifications',navKey:'notifications'}},
    {path:'admin',loadChildren:()=>import('./modules/user-management/user-management.routes').then(m=>m.USER_MANAGEMENT_ROUTES)},
    {path:'admin/system-configuration',loadChildren:()=>import('./modules/system-configuration/system-configuration.routes').then(m=>m.SYSTEM_CONFIGURATION_ROUTES)},
    // Older addresses for the same screens.
    {path:'system-settings',pathMatch:'full',redirectTo:'admin/system-configuration'},
    {path:'system-settings/currencies',pathMatch:'full',redirectTo:'admin/system-configuration/currencies'},
    {path:'currencies',pathMatch:'full',redirectTo:'admin/system-configuration/currencies'},
    {path:'admin/workflows',loadChildren:()=>import('./modules/workflows/workflows.routes').then(m=>m.WORKFLOW_ROUTES)},
    {path:'admin/audit',loadChildren:()=>import('./modules/audit/audit.routes').then(m=>m.AUDIT_ROUTES)},
    // The daily error report links to the endpoint errors under this older address.
    {path:'admin/system-configuration/audit-logs',pathMatch:'full',redirectTo:'admin/audit/errors'},
    {path:'not-allowed',component:NotAllowedComponent,title:'Not allowed · Portico',data:{title:'Not allowed'}},
    {path:'**',component:NotFoundComponent,title:'Not found · Portico'},
  ];
}

export const PCW_SHELL_ROUTE: Routes = [
  // Temporary back-office landing: its own page, outside the operations shell.
  {path:'backoffice',loadComponent:()=>import('./modules/backoffice/backoffice.component').then(module=>module.BackofficeComponent),
    canActivate:[AfterLoginGuard,restrictedSessionGuard,backofficeGuard],title:'Back office · Portico'},
  {path:'',component:PcwShellComponent,canActivate:[AfterLoginGuard,restrictedSessionGuard,operationsGuard],canActivateChild:[AfterLoginGuard],children:children()},
];

/** Guarded development route; preview fixtures stay inside its lazy chunk. */
export const PCW_DEVELOPMENT_ROUTE: Routes = [
  {path:'development',component:PcwShellComponent,canActivate:[developmentGuard],canActivateChild:[developmentGuard],children:[
    {path:'components',loadComponent:()=>import('./modules/development/component-preview/component-preview.component').then(module=>module.ComponentPreviewComponent),
      canDeactivate:[async(component:unknown)=> {
        const preview=component as {canLeave:()=>boolean | Promise<boolean>}; return preview.canLeave();
      }],data:{title:'Component previews',navKey:'components'},title:'Development previews · Portico'},
    ...children(),
  ]},
];
