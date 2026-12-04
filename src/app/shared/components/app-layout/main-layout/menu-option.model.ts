export interface MenuOption {
  title?: string;
  name: string;
  key?: string;
  image?: string;
  shortName?: string;
  permission: string[];
  route: string[];
  pathRoute?: string[];
  description?: string;
  icon?: string;
  iconType?: 'SVG' | 'MAT' | 'FA';
  visible?: boolean;
  featureCode?: string;
  menuFor?: string[];
  children?: MenuOption[];
}

function toAbsoluteRoute(modulePath: string, path: string): string[] {
  return [
    '',
    ...modulePath.split('/').filter(Boolean),
    ...String(path ?? '').split('/').filter(Boolean),
  ];
}

/** A route's permission (PCW route data: `permission`, one code or a list, any of them). */
function routePermission(data: any): string[] {
  const permission = data?.permissions?.only ?? data?.permission;
  if (!permission) return ['NO_PERMISSION'];
  return Array.isArray(permission) ? permission : [permission];
}

export function formatRoutesToMenu(
  routes: any[],
  modulePath: string = ''
): MenuOption[] {
  const menuOptions: MenuOption[] = [];
  const parentTitlePathMap = new Map<string, MenuOption[]>();
  routes = (routes ?? []).filter((x) => !!x?.data?.menu);

  for (const route of routes) {
    const {path, data} = route;

    if (data?.ignore !== true && path?.length > 0) {
      const {parentTitlePath, menu} = data;

      if (parentTitlePath) {
        const parentChildren = parentTitlePathMap.get(parentTitlePath) || [];

        parentChildren.push({
          name: menu.title,
          route: toAbsoluteRoute(modulePath, path),
          iconType: menu?.iconType,
          icon: menu?.icon,
          featureCode: data?.featureCode,
          menuFor: data?.menuFor,
          permission: routePermission(data),
        });
        parentTitlePathMap.set(parentTitlePath, parentChildren);
      }
    }
  }

  for (const route of routes) {
    const {path, data} = route;
    if (data?.ignore !== true && path?.length > 0) {
      const {parentTitlePath, menu} = data;
      if (!parentTitlePath) {
        const menuOption: MenuOption = {
          name: menu?.title,
          route: toAbsoluteRoute(modulePath, path),
          iconType: menu?.iconType,
          icon: menu?.icon,
          featureCode: data?.featureCode,
          menuFor: data?.menuFor,
          permission: routePermission(data),
        };

        const children = parentTitlePathMap.get(path) || [];
        if (children.length > 0) {
          menuOption.children = children;
        }
        menuOptions.push(menuOption);
      }
    }
  }

  return menuOptions;
}

/** A group may be opened by anyone who may open one of its pages. */
export function anyChildPermission(children: MenuOption[]): string[] {
  return [...new Set(children.flatMap((child) => child.permission ?? []))];
}
