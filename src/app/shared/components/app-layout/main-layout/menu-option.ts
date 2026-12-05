import {staffMenus} from './menu-option.staff';

export {bottomNavMenus} from './menu-option.staff';
import {MenuOption} from './menu-option.model';

export {MenuOption, formatRoutesToMenu} from './menu-option.model';

/** PCW is a staff app only (NCC also has portal menus here). */
export const menuOptions = (): MenuOption[] => staffMenus();
