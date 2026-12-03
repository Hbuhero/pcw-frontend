import {Routes} from '@angular/router';
import {permissionGuard} from '../../guards/permission.guard';

const data = (permission: string | string[]) => ({title: 'Audit', navKey: 'audit', permission});

/** /admin/audit/** — permissions as the backend declares them (any of a list is enough). */
export const AUDIT_ROUTES: Routes = [
  {
    path: '', loadComponent: () => import('./audit.component').then(m => m.AuditComponent),
    canActivate: [permissionGuard], data: data(['can_view_audit_logs', 'can_view_endpoint_logs', 'can_view_login_history']),
    children: [
      {path: '', title: 'Audit · Portico', loadComponent: () => import('./audit-overview/audit-overview.component').then(m => m.AuditOverviewComponent)},
      {path: 'logs', canActivate: [permissionGuard], data: data('can_view_audit_logs'), title: 'Change log · Portico',
        loadComponent: () => import('./audit-logs/audit-logs.component').then(m => m.AuditLogsComponent)},
      {path: 'sign-ins', canActivate: [permissionGuard], data: data(['can_view_login_history', 'can_view_audit_logs']), title: 'Sign-ins · Portico',
        loadComponent: () => import('./sign-ins/sign-ins.component').then(m => m.SignInsComponent)},
      {path: 'errors', canActivate: [permissionGuard], data: data('can_view_endpoint_logs'), title: 'Errors · Portico',
        loadComponent: () => import('./endpoint-errors/endpoint-errors.component').then(m => m.EndpointErrorsComponent)},
    ],
  },
];
