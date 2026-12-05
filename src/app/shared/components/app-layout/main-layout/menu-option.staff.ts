import {OPERATIONS_ROUTES} from '../../../../modules/operations/operations.routes';
import {MANAGEMENT_ROUTES} from '../../../../modules/management/management.routes';
import {USER_MANAGEMENT_ROUTES} from '../../../../modules/user-management/user-management.routes';
import {ADMIN_ROUTES} from '../../../../app-routes.admin';
import {anyChildPermission, formatRoutesToMenu, MenuOption} from './menu-option.model';

export {MenuOption, formatRoutesToMenu} from './menu-option.model';

const operation = () => formatRoutesToMenu(OPERATIONS_ROUTES).filter((menu) => menu.route.join('/') !== '/dashboard');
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
      name: 'Operation',
      route: ['', 'operation'],
      description: 'Rentals and work logs',
      icon: 'home',
      iconType: 'SVG',
      visible: true,
    }, operation()),
    group({
      name: 'Management',
      route: ['', 'management'],
      description: 'Customers, equipment and operators',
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

/**
 * The phone's bottom bar: the day-to-day pages, in this order, picked by their last path segment from the
 * menus the drawer shows (so a preview's /development routes and every permission carry over). Groups and
 * Administration stay in the drawer, which the bar's last button opens.
 */
const BOTTOM_NAV_PAGES = ['rentals', 'work-logs', 'operators', 'equipment', 'customers'];

export function bottomNavMenus(menus: MenuOption[]): MenuOption[] {
  const pages = menus.flatMap((menu) => menu.children ?? [menu]);
  return BOTTOM_NAV_PAGES
    .map((path) => pages.find((page) => page.route[page.route.length - 1] === path))
    .filter((page): page is MenuOption => !!page);
}
