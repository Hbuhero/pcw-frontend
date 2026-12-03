import {Routes} from '@angular/router';
import {permissionGuard} from '../../guards/permission.guard';

const page = (title: string, navKey: string, permission: string) => ({title, navKey, permission});

/** /admin/users and /admin/roles. Permissions match the backend's (apps/users, apps/rbac). */
export const USER_MANAGEMENT_ROUTES: Routes = [
  {path: 'users', canActivate: [permissionGuard], title: 'Users · Portico', data: page('Users', 'users', 'can_view_users'),
    loadComponent: () => import('./users/users.page').then(m => m.UsersPage)},
  {path: 'users/:uid', canActivate: [permissionGuard], title: 'User · Portico', data: page('User', 'users', 'can_view_users'),
    loadComponent: () => import('./users/user-detail.page').then(m => m.UserDetailPage)},
  {path: 'roles', canActivate: [permissionGuard], title: 'Roles · Portico', data: page('Roles and permissions', 'roles', 'can_view_roles'),
    loadComponent: () => import('./roles/roles.page').then(m => m.RolesPage)},
  {path: 'roles/:uid', canActivate: [permissionGuard], title: 'Role · Portico', data: page('Role', 'roles', 'can_view_roles'),
    loadComponent: () => import('./roles/role-detail.page').then(m => m.RoleDetailPage)},
];
