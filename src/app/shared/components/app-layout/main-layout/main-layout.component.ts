import {Component, computed, inject, Input, OnDestroy, OnInit} from '@angular/core';
import {BreakpointObserver, Breakpoints} from '@angular/cdk/layout';
import {Observable, Subscription} from 'rxjs';
import {filter, map} from 'rxjs/operators';
import {NavigationEnd, Router} from '@angular/router';
import {bottomNavMenus, MenuOption, menuOptions} from './menu-option';
import {IconTypeEnum} from '../../../interfaces/global-interfaces';
import {SettingsService} from '../../../../services/settings.service';
import {DialogService} from '../../../../services/dialog.service';
import {AuthService} from '../../../../services/auth.service';
import {AccountService} from '../../../../services/account.service';
import {ProfileService} from '../../../../services/profile.service';
import {ThemeService} from '../../../../services/theme.service';
import {NotificationInboxService} from '../../../../services/notification-inbox.service';
import {ChangePasswordComponent} from '../../../../modules/account/my-profile/change-password/change-password.component';
import {NotificationListComponent} from './notification-list/notification-list.component';

@Component({
  selector: 'app-main-layout',
  templateUrl: './main-layout.component.html',
  styleUrls: ['./main-layout.component.scss'],
  standalone: false
})
export class MainLayoutComponent implements OnInit, OnDestroy {

  menus: MenuOption[] = [];
  menuItems: MenuOption[] = [];
  /** The phone's bottom bar (see bottomNavMenus); a plain array, built once, for the same reason as the menus. */
  bottomNav: MenuOption[] = [];
  title: string = 'Portico';
  /** The current page's title, from the route's `data.title`. */
  pageTitle = 'Dashboard';
  @Input() showSideNav: boolean = true;
  readonly homeLink = ['', 'dashboard'];

  private readonly router = inject(Router);
  protected readonly authService = inject(AuthService);
  private readonly settingsService = inject(SettingsService);
  private readonly dialogService = inject(DialogService);
  private readonly inbox = inject(NotificationInboxService);
  private readonly profileService = inject(ProfileService);
  private readonly account = inject(AccountService);
  protected readonly theme = inject(ThemeService);
  private readonly breakpointObserver = inject(BreakpointObserver);
  isHandset$: Observable<boolean> = this.breakpointObserver.observe(Breakpoints.Handset).pipe(
    map(result => result.matches),
  );
  readonly unreadCount = this.inbox.unread;
  readonly themeLabel = computed(() => this.theme.isDark() ? 'Switch to light theme' : 'Switch to dark theme');

  profileMenu: { name: string; path: string; icon: string; slug: string; iconType: string }[] = [
    {name: 'My Profile', icon: 'user', path: '/admin/profile', slug: 'myProfile', iconType: IconTypeEnum.SVG},
    {name: 'Change Password', icon: 'lock', path: '', slug: 'changePassword', iconType: IconTypeEnum.SVG},
    {name: 'Logout', icon: 'logout', path: '', slug: 'logout', iconType: IconTypeEnum.SVG},
  ];

  isMenuOpen = false;
  isSidebarCollapsed = false;
  readonly expandedSidebarWidth = 272;
  readonly collapsedSidebarWidth = 84;

  toggleMenu() {
    this.isMenuOpen = !this.isMenuOpen;
  }

  get contentOffset(): number {
    if (this.isHandsetSnapshot()) {
      return 0;
    }
    return this.isSidebarCollapsed ? this.collapsedSidebarWidth : this.expandedSidebarWidth;
  }

  toggleSidebar(drawer: any) {
    if (this.isHandsetSnapshot()) {
      drawer.toggle();
      return;
    }
    this.isSidebarCollapsed = !this.isSidebarCollapsed;
  }

  /** On a phone the drawer overlays the page, so following a link closes it. */
  closeOnHandset(drawer: {close: () => unknown}) {
    if (this.isHandsetSnapshot()) drawer.close();
  }

  private isHandsetSnapshot(): boolean {
    return window.matchMedia('(max-width: 599px)').matches;
  }

  /** Recomputed when a profile save bumps AccountService.profileVersion. */
  readonly accountName = computed(() => { this.account.profileVersion(); return this.authService.displayName(); });
  readonly shortName = computed(() => { this.account.profileVersion(); return this.authService.shortName(); });
  readonly accountEmail = computed(() => { this.account.profileVersion(); return this.authService.getLoggedUser().email; });
  readonly hasPassword = computed(() => { this.account.profileVersion(); return this.authService.getLoggedUser().hasPassword; });

  sub = new Subscription();

  ngOnInit() {
    this.syncRoute();
    void this.profileService.ensureLoaded();
    this.inbox.start();
    this.menus = menuOptions();
    this.menuItems = this.menus;
    this.bottomNav = bottomNavMenus(this.menuItems);
    this.sub.add(
      this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)).subscribe(() => {
        this.syncRoute();
      })
    );
  }

  private syncRoute(): void {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) route = route.firstChild;
    this.pageTitle = route.data['title'] || 'Portico';
  }

  async profileAction(profMenu: { name: string; path: string; icon: string; slug: string }) {
    switch (profMenu.slug) {
      case 'logout':
        await this.logOut();
        break;
      case 'changePassword':
        this.dialogService.openModal({component: ChangePasswordComponent, width: '460px'});
        break;
      case 'myProfile':
        await this.router.navigateByUrl(profMenu.path);
        break;
    }
  }

  focusMain(event: Event): void {
    event.preventDefault();
    document.getElementById('main-content')?.focus();
  }

  inAppNotification() {
    this.settingsService.openDialogModal({
      component: NotificationListComponent,
      position: {
        top: '0',
        right: '0',
        bottom: '0'
      },
      panelClass: ['!rounded-none'],
      height: '100%',
      width: '480px',
    }).subscribe(() => void this.inbox.refreshCount());
  }

  ngOnDestroy() {
    this.sub.unsubscribe();
  }

  async logOut() {
    const confirmed = await this.dialogService.confirmation({
      title: 'Sign out of Portico?', message: 'You will need to sign in again to continue.', confirmLabel: 'Sign out',
    });
    if (!confirmed) return;
    this.inbox.stop();
    await this.authService.logout();
    this.profileService.clear();
  }
}
