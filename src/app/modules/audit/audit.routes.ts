import {Routes} from '@angular/router';
import {permissionGuard} from '../../guards/permission.guard';

const data = (permission: string | string[]) => ({title: 'Audit', navKey: 'audit', permission});

/** /admin/audit/** — permissions as the backend declares them (any of a list is enough). */
export const AUDIT_ROUTES: Routes = [
  {
    path: '', loadComponent: () => import('./audit.page').then(m => m.AuditPage),
    canActivate: [permissionGuard], data: data(['can_view_audit_logs', 'can_view_endpoint_logs', 'can_view_login_history']),
    children: [
      {path: '', title: 'Audit · Portico', loadComponent: () => import('./audit-overview.page').then(m => m.AuditOverviewPage)},
      {path: 'logs', canActivate: [permissionGuard], data: data('can_view_audit_logs'), title: 'Change log · Portico',
        loadComponent: () => import('./audit-logs.page').then(m => m.AuditLogsPage)},
      {path: 'sign-ins', canActivate: [permissionGuard], data: data(['can_view_login_history', 'can_view_audit_logs']), title: 'Sign-ins · Portico',
        loadComponent: () => import('./sign-ins.page').then(m => m.SignInsPage)},
      {path: 'errors', canActivate: [permissionGuard], data: data('can_view_endpoint_logs'), title: 'Errors · Portico',
        loadComponent: () => import('./endpoint-errors.page').then(m => m.EndpointErrorsPage)},
    ],
  },
];
