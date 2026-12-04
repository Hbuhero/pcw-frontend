import {OPERATIONS_ROUTES} from '../../../../modules/operations/operations.routes';
import {MANAGEMENT_ROUTES} from '../../../../modules/management/management.routes';
import {USER_MANAGEMENT_ROUTES} from '../../../../modules/user-management/user-management.routes';
import {ADMIN_ROUTES} from '../../../../app-routes.admin';
import {anyChildPermission, formatRoutesToMenu, MenuOption} from './menu-option.model';

export {MenuOption, formatRoutesToMenu} from './menu-option.model';

const workspace = () => formatRoutesToMenu(OPERATIONS_ROUTES).filter((menu) => menu.route.join('/') !== '/dashboard');
const management = () => formatRoutesToMenu(MANAGEMENT_ROUTES);
const administration = () => [
  ...formatRoutesToMenu(USER_MANAGEMENT_ROUTES, 'admin'),
  ...formatRoutesToMenu(ADMIN_ROUTES),
];

/** A group of child menus; its permission is any of its children's, as in NCC's group menus. */
function group(menu: Omit<MenuOption, 'children' | 'permission'>, children: MenuOption[]): MenuOption {
  return {...menu, children, permission: anyChildPermission(children)};
}

/**
 * Built once, when the layout starts: the menus read the route files, and those are only safe to read
 * at runtime (importing them at module load would be circular). The result must be plain arrays: the
 * sidebar binds them to *ngxPermissionsOnly and *ngFor, and a fresh array on every read re-renders the
 * sidebar on every change detection, which never settles and freezes the page.
 */
export function staffMenus(): MenuOption[] {
  return [
    {
      name: 'Dashboard',
      route: ['', 'dashboard'],
      description: 'Rentals, availability and breakdowns at a glance',
      icon: 'grid',
      iconType: 'SVG',
      visible: true,
      permission: ['NO_PERMISSION'],
    },
    group({
      name: 'Workspace',
      route: ['', 'workspace'],
      description: 'Rentals, work logs, breakdowns and maintenance',
      icon: 'home',
      iconType: 'SVG',
      visible: true,
    }, workspace()),
    group({
      name: 'Management',
      route: ['', 'management'],
      description: 'Invoices, customers, equipment and operators',
      icon: 'list',
      iconType: 'SVG',
      visible: true,
    }, management()),
    group({
      name: 'Administration',
      route: ['', 'admin'],
      description: 'Users, roles, workflows, audit and system configuration',
      icon: 'shield',
      iconType: 'SVG',
      visible: true,
    }, administration()),
  ];
}
