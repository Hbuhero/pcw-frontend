import { Routes } from '@angular/router';
import { CONFIGURATION_PERMISSIONS } from './modules/system-configuration/sections';
import { WORKFLOW_PERMISSIONS } from './store/entities/workflow/workflow.model';

const AUDIT_PERMISSIONS = ['can_view_audit_logs', 'can_view_endpoint_logs', 'can_view_login_history'];

/**
 * Administration. Paths under admin/ match the deep links the backend writes into notifications
 * (apps/notifications/routes.py), so a link in an email opens the right screen. Routes with
 * `data.menu` appear in the side bar; Users and Roles come from USER_MANAGEMENT_ROUTES.
 */
export const ADMIN_ROUTES: Routes = [
  { path: 'admin/profile', loadChildren: () => import('./modules/account/account.routes').then(m => m.ACCOUNT_ROUTES) },
  { path: 'profile', pathMatch: 'full', redirectTo: 'admin/profile' },
  {
    path: 'admin/notifications', loadComponent: () => import('./modules/account/notifications/notifications.component').then(m => m.NotificationsComponent),
    title: 'Notifications · Portico', data: { title: 'Notifications', navKey: 'notifications' }
  },
  { path: 'admin', loadChildren: () => import('./modules/user-management/user-management.routes').then(m => m.USER_MANAGEMENT_ROUTES) },
  {
    path: 'admin/workflows', loadChildren: () => import('./modules/workflows/workflows.routes').then(m => m.WORKFLOW_ROUTES),
    data: { menu: { title: 'Workflows', icon: 'chart', iconType: 'SVG' }, permission: WORKFLOW_PERMISSIONS }
  },
  {
    path: 'admin/audit', loadChildren: () => import('./modules/audit/audit.routes').then(m => m.AUDIT_ROUTES),
    data: { menu: { title: 'Audit', icon: 'list', iconType: 'SVG' }, permission: AUDIT_PERMISSIONS }
  },
  {
    path: 'admin/system-configuration', loadChildren: () => import('./modules/system-configuration/system-configuration.routes').then(m => m.SYSTEM_CONFIGURATION_ROUTES),
    data: { menu: { title: 'System configuration', icon: 'settings', iconType: 'SVG' }, permission: CONFIGURATION_PERMISSIONS }
  },
  // Older addresses for the same screens.
  { path: 'system-settings', pathMatch: 'full', redirectTo: 'admin/system-configuration' },
  { path: 'system-settings/currencies', pathMatch: 'full', redirectTo: 'admin/system-configuration/currencies' },
  { path: 'currencies', pathMatch: 'full', redirectTo: 'admin/system-configuration/currencies' },
  // The daily error report links to the endpoint errors under this older address.
  { path: 'admin/system-configuration/audit-logs', pathMatch: 'full', redirectTo: 'admin/audit/errors' },
];
