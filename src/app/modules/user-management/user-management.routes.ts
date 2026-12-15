import { Routes } from '@angular/router';
import { permissionGuard } from '../../guards/permission.guard';

/** /admin/users and /admin/roles. Permissions match the backend's (apps/users, apps/rbac). */
export const USER_MANAGEMENT_ROUTES: Routes = [
  {
    path: 'users',
    loadComponent: () => import('./users/users.component').then(m => m.UsersComponent),
    canActivate: [permissionGuard],
    title: 'Users · Portico',
    data: {
      menu: { title: 'Users', icon: 'user_management', iconType: 'SVG' },
      title: 'Users',
      navKey: 'users',
      permission: 'can_view_users'
    }
  },
  {
    path: 'users/:uid',
    loadComponent: () => import('./users/user-detail/user-detail.component').then(m => m.UserDetailComponent),
    canActivate: [permissionGuard],
    title: 'User · Portico',
    data: {
      title: 'User',
      navKey: 'users',
      permission: 'can_view_users'
    }
  },
  {
    path: 'roles',
    loadComponent: () => import('./roles/roles.component').then(m => m.RolesComponent),
    canActivate: [permissionGuard],
    title: 'Roles · Portico',
    data: {
      menu: { title: 'Roles and permissions', icon: 'key', iconType: 'SVG' },
      title: 'Roles and permissions',
      navKey: 'roles',
      permission: 'can_view_roles'
    }
  },
  {
    path: 'roles/:uid',
    loadComponent: () => import('./roles/role-detail/role-detail.component').then(m => m.RoleDetailComponent),
    canActivate: [permissionGuard],
    title: 'Role · Portico',
    data: {
      title: 'Role',
      navKey: 'roles',
      permission: 'can_view_roles'
    }
  },
];
