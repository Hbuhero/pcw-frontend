import { inject } from '@angular/core';
import { CanActivateFn, Routes } from '@angular/router';
import { permissionGuard } from '../../guards/permission.guard';
import { ProfileService } from '../../services/profile.service';

/** Detail renders its own access-denied state without exposing rental data. */
const rentalDetailGuard: CanActivateFn = async () => {
  await inject(ProfileService).ensureLoaded();
  return true;
};

/**
 * Dashboard and the Operation group. Routes with `data.menu` appear in the side bar
 * (formatRoutesToMenu in shared/components/app-layout/main-layout/menu-option.model.ts).
 */
export const OPERATIONS_ROUTES: Routes = [
  { path: 'dashboard', loadComponent: () => import('../dashboard/dashboard.component').then(module => module.DashboardComponent), title: 'Dashboard · Portico', data: { menu: { title: 'Dashboard', icon: 'grid', iconType: 'SVG' }, title: 'Dashboard', navKey: 'dashboard' } },
  { path: 'rentals/:id', loadComponent: () => import('./rental/specific-rental/specific-rental.component').then(module => module.SpecificRentalComponent), canActivate: [rentalDetailGuard], title: 'Rental · Portico', data: { title: 'Rental', navKey: 'rentals', permission: 'can_view_rentals' } },
  { path: 'rentals', loadComponent: () => import('./rental/rental.component').then(module => module.RentalComponent), canActivate: [permissionGuard], title: 'Rentals · Portico', data: { menu: { title: 'Rentals', icon: 'file', iconType: 'SVG' }, title: 'Rentals', navKey: 'rentals', permission: 'can_view_rentals' } },
  { path: 'work-logs/table', pathMatch: 'full', redirectTo: 'work-logs' },
  {
    path: 'work-logs', loadComponent: () => import('./work-log/work-log.component').then(module => module.WorkLogComponent), canActivate: [permissionGuard],
    canDeactivate: [(component: { canLeave: () => Promise<boolean> }) => component.canLeave()], title: 'Work Log · Portico', data: { menu: { title: 'Work Log', icon: 'calendar', iconType: 'SVG' }, title: 'Work Log', navKey: 'work-logs', permission: 'can_view_workdays' }
  },
];
