import {Component, EventEmitter, inject, Input, OnInit, Output} from '@angular/core';
import {NavigationEnd, Router} from '@angular/router';
import {filter} from 'rxjs/operators';
import {MenuOption} from '../main-layout/menu-option';

const CLOSED_MENUS_KEY = 'pcw.sidebar.closedGroups';

function readClosedMenus(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(CLOSED_MENUS_KEY) ?? '[]');
    return Array.isArray(stored) ? stored.filter((key): key is string => typeof key === 'string') : [];
  } catch {
    return [];
  }
}

@Component({
  selector: 'app-side-bar',
  templateUrl: './side-bar.component.html',
  styleUrl: './side-bar.component.scss',
  standalone: false
})
export class SideBarComponent implements OnInit {

  @Input() collapsed = false;
  @Input() subtitle = 'Construction Works';
  @Input() homeLink: string[] = ['', 'dashboard'];

  @Output() collapsedChange = new EventEmitter<boolean>();
  /** A link was followed (the handset drawer closes on it). */
  @Output() navigated = new EventEmitter<void>();
  @Input({required: true}) title: string;
  router = inject(Router);

  mappedMenuOptions: MenuOption[] = [];
  private baseMenuOptions: MenuOption[] = [];
  /**
   * Groups start open and are tracked by what the user closed, not what is open: a group added later
   * shows open without a migration. The choice is kept per browser so a reload doesn't undo it.
   */
  private closedMenus = new Set<string>(readClosedMenus());
  private _menuOptions: MenuOption[] = [];

  @Input({required: true})
  set menuOptions(value: MenuOption[]) {
    this._menuOptions = value ?? [];
    this.syncMenuOptions();
  }
  get menuOptions(): MenuOption[] {
    return this._menuOptions;
  }

  ngOnInit(): void {
    this.syncMenuOptions();
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => this.revealActiveGroup());
  }

  menuKey(menu: MenuOption): string {
    return (menu?.route ?? []).filter(Boolean).join('/') || menu?.name || '';
  }

  private syncMenuOptions(): void {
    this.baseMenuOptions = this.menuOptions ?? [];
    this.mappedMenuOptions = this.baseMenuOptions;
    this.revealActiveGroup();
  }

  /** Opens the group holding the current page (reached by a link elsewhere), leaving the others as they are. */
  private revealActiveGroup(): void {
    const currentUrl = this.router.url.split('?')[0];
    const active = this.mappedMenuOptions.find((menu) => menu.children?.some((child) => {
      const childUrl = '/' + (child.route ?? []).filter(Boolean).join('/');
      return currentUrl === childUrl || currentUrl.startsWith(childUrl + '/');
    }));
    if (active && this.closedMenus.delete(this.menuKey(active))) this.saveClosedMenus();
  }

  toggleGroup(menu: MenuOption): void {
    if (this.collapsed) {
      // Expanding the rail to reach a group should show it open, not toggle it shut.
      this.collapsedChange.emit(false);
      if (this.closedMenus.delete(this.menuKey(menu))) this.saveClosedMenus();
      return;
    }
    const key = this.menuKey(menu);
    if (!this.closedMenus.delete(key)) this.closedMenus.add(key);
    this.saveClosedMenus();
  }

  isExpanded(menu: MenuOption): boolean {
    return !this.closedMenus.has(this.menuKey(menu));
  }

  private saveClosedMenus(): void {
    try {
      localStorage.setItem(CLOSED_MENUS_KEY, JSON.stringify([...this.closedMenus]));
    } catch {
      // Storage can be full or blocked (private mode); the choice then lasts for this visit only.
    }
  }

  isItemActive(menu: MenuOption): boolean {
    return this.matchesCurrentUrl(menu);
  }

  private matchesCurrentUrl(menu: MenuOption): boolean {
    const currentUrl = this.router.url.split('?')[0];
    const urls = [
      menu.route,
      ...(menu.children?.map((child) => child.route) ?? []),
    ]
      .filter((route) => !!route?.length)
      .map((route) => '/' + route.filter(Boolean).join('/'));

    return urls.some((url) => currentUrl === url || currentUrl.startsWith(url + '/'));
  }

  async openLanding() {
    await this.router.navigate(this.homeLink);
    this.navigated.emit();
  }
}
