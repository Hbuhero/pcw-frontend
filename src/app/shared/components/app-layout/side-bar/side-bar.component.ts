import {Component, EventEmitter, inject, Input, OnInit, Output} from '@angular/core';
import {NavigationEnd, Router} from '@angular/router';
import {filter} from 'rxjs/operators';
import {MenuOption} from '../main-layout/menu-option';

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
  expandedMenus = new Set<string>();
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
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => this.expandActiveGroups());
  }

  menuKey(menu: MenuOption): string {
    return (menu?.route ?? []).filter(Boolean).join('/') || menu?.name || '';
  }

  private syncMenuOptions(): void {
    this.baseMenuOptions = this.menuOptions ?? [];
    this.mappedMenuOptions = this.baseMenuOptions;
    this.expandActiveGroups();
  }

  private expandActiveGroups(): void {
    const currentUrl = this.router.url.split('?')[0];
    let activeKey: string | null = null;
    for (const menu of this.mappedMenuOptions) {
      const childActive = menu.children?.some((child) => {
        const childUrl = '/' + (child.route ?? []).filter(Boolean).join('/');
        return currentUrl === childUrl || currentUrl.startsWith(childUrl + '/');
      });
      if (childActive) {
        activeKey = this.menuKey(menu);
      }
    }
    if (activeKey) this.expandedMenus = new Set([activeKey]);
  }

  toggleGroup(menu: MenuOption): void {
    if (this.collapsed) {
      this.collapsedChange.emit(false);
    }
    const key = this.menuKey(menu);
    this.expandedMenus = this.expandedMenus.has(key) ? new Set() : new Set([key]);
  }

  isExpanded(menu: MenuOption): boolean {
    return this.expandedMenus.has(this.menuKey(menu));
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
