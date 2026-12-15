import { Routes } from '@angular/router';
import { permissionGuard } from '../../guards/permission.guard';

const page = (title: string, navKey: string, permission: string, menu?: { title: string; icon: string }) =>
  ({ title, navKey, permission, ...(menu ? { menu: { ...menu, iconType: 'SVG' } } : {}) });

/** /admin/users and /admin/roles. Permissions match the backend's (apps/users, apps/rbac). */
export const USER_MANAGEMENT_ROUTES: Routes = [
  {
    path: 'users', canActivate: [permissionGuard], title: 'Users · Portico', data: page('Users', 'users', 'can_view_users', { title: 'Users', icon: 'user_management' }),
    loadComponent: () => import('./users/users.component').then(m => m.UsersComponent)
  },
  {
    path: 'users/:uid', canActivate: [permissionGuard], title: 'User · Portico', data: page('User', 'users', 'can_view_users'),
    loadComponent: () => import('./users/user-detail/user-detail.component').then(m => m.UserDetailComponent)
  },
  {
    path: 'roles', canActivate: [permissionGuard], title: 'Roles · Portico', data: page('Roles and permissions', 'roles', 'can_view_roles', { title: 'Roles and permissions', icon: 'key' }),
    loadComponent: () => import('./roles/roles.component').then(m => m.RolesComponent)
  },
  {
    path: 'roles/:uid', canActivate: [permissionGuard], title: 'Role · Portico', data: page('Role', 'roles', 'can_view_roles'),
    loadComponent: () => import('./roles/role-detail/role-detail.component').then(m => m.RoleDetailComponent)
  },
];
