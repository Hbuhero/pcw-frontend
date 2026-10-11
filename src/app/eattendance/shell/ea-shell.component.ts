import {ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {NavigationEnd, Router, RouterOutlet} from '@angular/router';
import {filter} from 'rxjs/operators';
import {FormsModule} from '@angular/forms';
import {
  ConfirmService, NavUser, PageHeaderComponent, SearchFieldComponent, SidebarComponent, ThemeToggleComponent,
  TopBarComponent,
} from '../../shared/ui';
import {DarkModeService} from '../../services/dark-mode.service';
import {AuthService} from '../../services/auth.service';
import {EaNavigationService} from './ea-navigation.service';

function initialsOf(name: string | undefined | null): string {
  return (name || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase();
}

/**
 * The eAttendance app shell: 256px sidebar + main column (top bar with search and theme toggle,
 * page header, routed screen). Sidebar modules come from EaNavigationService and stay empty until
 * a feature module registers its nav. Min width 1320, full height.
 */
@Component({
  selector: 'ea-shell',
  standalone: true,
  imports: [
    RouterOutlet, FormsModule, SidebarComponent, TopBarComponent, SearchFieldComponent, ThemeToggleComponent,
    PageHeaderComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ea-sidebar [modules]="nav.modules()" [active]="active()" [open]="openModules()" [user]="user()"
                [userMenu]="signedIn()" (select)="go($event)" (toggle)="toggle($event)" (userClick)="signOut()"/>
    <div class="main">
      <ea-top-bar>
        <ea-search-field [ngModel]="query()" (ngModelChange)="query.set($event)"/>
        <ea-theme-toggle [theme]="theme.theme()" (toggle)="theme.toggleDarkMode()"/>
      </ea-top-bar>
      <main>
        <ea-page-header [kicker]="header().kicker" [title]="header().title" [sub]="header().sub"/>
        <router-outlet/>
      </main>
    </div>
  `,
  styles: [`
    :host {
      width: 100%; min-width: var(--app-min-w); height: 100vh; position: relative; display: flex; overflow: hidden;
      font-family: var(--font); background: var(--page); color: var(--text-1);
    }
    .main { position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column; }
    main { flex: 1; min-width: 0; overflow-y: auto; padding: var(--pad-page); }
  `],
})
export class EaShellComponent {
  protected readonly nav = inject(EaNavigationService);
  protected readonly theme = inject(DarkModeService);
  protected readonly query = signal('');
  protected readonly openModules = signal<Record<string, boolean>>({});
  protected readonly active = signal<string | null>(null);

  protected readonly signedIn = signal(false);
  protected readonly user = signal<NavUser | null>(null);

  protected readonly header = computed(() => this.routeData());

  private readonly auth = inject(AuthService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);

  constructor() {
    this.signedIn.set(this.auth.alreadyLoggedIn());
    this.auth.user$
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(profile => {
        if (!profile) {
          this.user.set(null);
          return;
        }
        const name = profile.fullName || [profile.firstName, profile.lastName].filter(Boolean).join(' ') || profile.username || '';
        this.user.set({
          name,
          role: profile.role?.map(r => r?.name || r?.code).filter(Boolean).join(', ') || 'eAttendance user',
          initials: initialsOf(name),
        });
      });
    this.syncRoute();
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(() => this.syncRoute());
  }

  protected go(key: string): void {
    const modules = this.nav.modules();
    const module = modules.find(m => m.key === key);
    const child = module ? null : modules.flatMap(m => m.children || []).find(c => c.key === key);
    const route = child?.route || module?.route || key;
    void this.router.navigateByUrl('/' + route);
    this.openModules.update(o => (module ? {...o, [module.key]: true} : o));
  }

  protected toggle(e: {key: string; open: boolean}): void {
    this.openModules.update(o => ({...o, [e.key]: e.open}));
  }

  protected async signOut(): Promise<void> {
    if (!this.signedIn()) return;
    const ok = await this.confirm.ask({
      title: 'Sign out of eAttendance?', message: 'You will need your password to sign in again.', confirmLabel: 'Sign out', tone: 'accent', icon: 'logout',
    });
    if (ok) await this.auth.logout();
  }

  private syncRoute(): void {
    let r = this.router.routerState.snapshot.root;
    while (r?.firstChild) r = r.firstChild;
    this.active.set((r?.data?.['navKey'] as string | undefined) ?? null);
  }

  private routeData(): {kicker: string | null; title: string; sub: string | null} {
    let r = this.router.routerState.snapshot.root;
    while (r?.firstChild) r = r.firstChild;
    return {
      kicker: (r?.data?.['kicker'] as string | null) ?? null,
      title: (r?.data?.['title'] as string | undefined) ?? 'eAttendance',
      sub: (r?.data?.['sub'] as string | null) ?? null,
    };
  }
}