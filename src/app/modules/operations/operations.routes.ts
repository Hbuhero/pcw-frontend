import {inject} from '@angular/core';
import {CanActivateFn, Routes} from '@angular/router';
import {permissionGuard} from '../../guards/permission.guard';
import {AccessService} from '../../services/access.service';

/** Detail renders its own access-denied state without exposing rental data. */
const rentalDetailGuard: CanActivateFn = async () => {
  await inject(AccessService).ensureLoaded();
  return true;
};

/**
 * Dashboard and the Workspace group. Routes with `data.menu` appear in the side bar
 * (formatRoutesToMenu in shared/components/app-layout/main-layout/menu-option.model.ts).
 */
export const OPERATIONS_ROUTES: Routes = [
    {path:'dashboard',loadComponent:()=>import('./dashboard/dashboard.component').then(module=>module.DashboardComponent),title:'Dashboard · Portico',data:{menu:{title:'Dashboard',icon:'grid',iconType:'SVG'},title:'Dashboard',navKey:'dashboard'}},
    {path:'rentals/:id',loadComponent:()=>import('./rental/specific-rental/specific-rental.component').then(module=>module.SpecificRentalComponent),canActivate:[rentalDetailGuard],title:'Rental · Portico',data:{title:'Rental',navKey:'rentals',permission:'can_view_rentals'}},
    {path:'rentals',loadComponent:()=>import('./rental/rental.component').then(module=>module.RentalComponent),canActivate:[permissionGuard],title:'Rentals · Portico',data:{menu:{title:'Rentals',icon:'file',iconType:'SVG'},title:'Rentals',navKey:'rentals',permission:'can_view_rentals'}},
    {path:'work-logs/table',pathMatch:'full',redirectTo:'work-logs'},
    {path:'work-logs',loadComponent:()=>import('./work-log/work-log.component').then(module=>module.WorkLogComponent),canActivate:[permissionGuard],
      canDeactivate:[(component:{canLeave:()=>Promise<boolean>})=>component.canLeave()],title:'Work Log · Portico',data:{menu:{title:'Work Log',icon:'calendar',iconType:'SVG'},title:'Work Log',navKey:'work-logs',permission:'can_view_workdays'}},
    {path:'breakdowns/:id',loadComponent:()=>import('./breakdown/specific-breakdown/specific-breakdown.component').then(module=>module.SpecificBreakdownComponent),canActivate:[rentalDetailGuard],title:'Breakdown · Portico',data:{title:'Breakdown',navKey:'breakdowns',permission:'can_view_breakdowns'}},
    {path:'breakdowns',loadComponent:()=>import('./breakdown/breakdown.component').then(module=>module.BreakdownComponent),canActivate:[permissionGuard],title:'Breakdowns · Portico',data:{menu:{title:'Breakdowns',icon:'alert',iconType:'SVG'},title:'Breakdowns',navKey:'breakdowns',permission:'can_view_breakdowns'}},
    {path:'maintenance/:id',loadComponent:()=>import('./maintenance/specific-maintenance/specific-maintenance.component').then(module=>module.SpecificMaintenanceComponent),canActivate:[rentalDetailGuard],title:'Maintenance task · Portico',data:{title:'Maintenance task',navKey:'maintenance',permission:'can_view_maintenance'}},
    {path:'maintenance',loadComponent:()=>import('./maintenance/maintenance.component').then(module=>module.MaintenanceComponent),canActivate:[permissionGuard],title:'Maintenance · Portico',data:{menu:{title:'Maintenance',icon:'settings',iconType:'SVG'},title:'Maintenance',navKey:'maintenance',permission:'can_view_maintenance'}},
];
