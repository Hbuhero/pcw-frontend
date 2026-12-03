import {ChangeDetectionStrategy, Component, computed, DestroyRef, HostListener, inject, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {NavigationEnd,Router,RouterLink,RouterOutlet} from '@angular/router';
import {filter} from 'rxjs';
import {SidebarComponent,TopBarComponent} from '../shared/ui/navigation/navigation.components';
import {ButtonComponent,IconButtonComponent} from '../shared/ui/actions/actions.components';
import {DrawerComponent,ConfirmService} from '../shared/ui/overlays/overlays.components';
import {AuthService} from '../services/auth.service';
import {PcwNavigationService} from './pcw-navigation.service';
import {AccessService} from '../services/access.service';
import {IconComponent} from '../shared/ui/core/icon.component';
import {ThemeService} from '../services/theme.service';
import {NotificationInboxService} from '../services/notification-inbox.service';
import {NotificationBellComponent} from './account/notification-bell.component';
import {UserAvatarComponent} from './account/user-avatar.component';
import {ChangePasswordDialogComponent} from './account/change-password-dialog.component';
import {CONFIGURATION_PERMISSIONS} from '../modules/system-configuration/sections';
import {WORKFLOW_PERMISSIONS} from '../shared/domain/workflow';
@Component({
  selector:'pcw-shell',standalone:true,
  imports:[RouterLink,RouterOutlet,SidebarComponent,TopBarComponent,IconButtonComponent,ButtonComponent,DrawerComponent,IconComponent,
    NotificationBellComponent,UserAvatarComponent,ChangePasswordDialogComponent],
  changeDetection:ChangeDetectionStrategy.OnPush,
  template:`
    <a class="skip" href="#main-content" (click)="focusMain($event)">Skip to main content</a>
    <aside class="rail"><ea-sidebar [modules]="modules()" [prefix]="prefix()" [active]="context().key"/></aside>
    <div class="main">
      <ea-top-bar>
        <div left class="context">
          <ea-icon-button class="menu-trigger" icon="menu" label="Open navigation" (pressed)="navOpen.set(true)"/>
          <nav aria-label="Breadcrumb"><a [routerLink]="prefix() + '/dashboard'">Portico</a><span aria-hidden="true">/</span><span aria-current="page">{{ context().title }}</span></nav>
        </div>
        <div class="header-actions">
          <button type="button" class="header-button" [attr.aria-label]="theme.isDark() ? 'Switch to light theme' : 'Switch to dark theme'"
            [attr.title]="theme.isDark() ? 'Switch to light theme' : 'Switch to dark theme'" (click)="theme.toggle()">
            <ea-icon [name]="theme.isDark() ? 'sun' : 'moon'" [size]="20" color="var(--color-text)"/>
          </button>
          @if (!preview()) { <pcw-notification-bell/> }
          <div class="account">
            <button type="button" class="account-trigger" [attr.title]="accountName()" [attr.aria-expanded]="accountOpen()" aria-controls="account-menu"
              (click)="accountOpen.set(!accountOpen())">
              @if (preview()) { <span class="preview-avatar" aria-hidden="true">P</span> } @else { <pcw-user-avatar [size]="32"/> }
              <span class="account-name">{{ shortName() }}</span>
              <ea-icon name="chevronDown" [size]="16" color="var(--color-text-secondary)"/>
            </button>
            @if (accountOpen()) {
              <div id="account-menu" class="account-panel">
                @if (preview()) {
                  <p>Development-only role preview</p>
                  <ea-button variant="secondary" (pressed)="changePreviewRole()">{{ role() === 'SUPER_ADMIN' ? 'Show data-entry view' : 'Show super-admin view' }}</ea-button>
                } @else {
                  <div class="who">
                    <pcw-user-avatar [size]="40"/>
                    <div><strong>{{ accountName() }}</strong><span>{{ access.profile()?.email }}</span></div>
                  </div>
                  <ul class="menu">
                    <li><a [routerLink]="prefix() + '/admin/profile'" (click)="accountOpen.set(false)"><ea-icon name="user" [size]="18"/>My profile</a></li>
                    @if (access.profile()?.hasPassword !== false) {
                      <li><button type="button" (click)="openChangePassword()"><ea-icon name="lock" [size]="18"/>Change password</button></li>
                    }
                    <li class="separator"><button type="button" class="danger" (click)="signOut()"><ea-icon name="logout" [size]="18"/>Log out</button></li>
                  </ul>
                }
              </div>
            }
          </div>
        </div>
      </ea-top-bar>
      <main id="main-content" tabindex="-1">
        @if (preview()) { <div class="preview-note">Development preview · Fictional data · No persistence</div> }
        @if (!preview() && access.error()) { <div class="access-error" role="alert">{{ access.error() }} <ea-button variant="ghost" (pressed)="retryAccess()">Retry access check</ea-button></div> }
        <div class="page-heading"><h1>{{ context().title }}</h1></div>
        <router-outlet/>
      </main>
    </div>
    <pcw-change-password-dialog [open]="passwordOpen()" (close)="passwordOpen.set(false)"/>
    <ea-drawer [open]="navOpen()" title="Navigation" side="left" [width]="280" (close)="navOpen.set(false)">
      <ea-sidebar [modules]="modules()" [prefix]="prefix()" [active]="context().key" (select)="navOpen.set(false)"/>
    </ea-drawer>
  `,
  styles:[`
    :host { display:grid; grid-template-columns:240px minmax(0,1fr); min-height:100dvh; background:var(--color-canvas); color:var(--color-text); }
    .rail { position:sticky; top:0; height:100dvh; } .main { min-width:0; }
    ea-top-bar { position:sticky; top:0; z-index:20; } .context { display:flex; align-items:center; gap:8px; min-width:0; }
    nav { display:flex; gap:12px; align-items:center; min-width:0; font-size:14px; } nav a { color:var(--color-text-secondary); text-decoration:none; }
    nav span[aria-current] { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    main { max-width:1664px; margin:0 auto; padding:var(--pad-page); min-width:0; container-type:inline-size; }
    main:focus { outline:none; } .page-heading { display:flex; align-items:center; justify-content:space-between; gap:16px; margin-bottom:24px; }
    h1 { margin:0; font-size:28px; line-height:36px; font-weight:600; } .view-access { color:var(--color-text-secondary); font-size:12px; }
    .preview-note { margin-bottom:16px; color:var(--color-warning); font-size:12px; line-height:18px; }
    .access-error { margin-bottom:20px; padding:12px 16px; border:1px solid var(--color-danger); border-radius:8px; display:flex; align-items:center; gap:12px; color:var(--color-danger); }
    .header-actions { display:flex; align-items:center; gap:4px; }
    .header-button { display:grid; place-items:center; width:44px; height:44px; padding:0; border:0; border-radius:8px; background:transparent; cursor:pointer; }
    .header-button:hover { background:var(--color-surface-subtle); } .header-button:focus-visible { outline:none; box-shadow:var(--ring-focus); }
    .account { position:relative; margin-left:4px; }
    .account-trigger { display:flex; gap:8px; align-items:center; min-height:44px; border:0; border-radius:8px; background:transparent; padding:4px 8px 4px 4px; color:var(--color-text); text-align:left; font:500 14px var(--font); cursor:pointer; }
    .account-trigger:hover { background:var(--color-surface-subtle); } .account-trigger:focus-visible { outline:none; box-shadow:var(--ring-focus); }
    .account-name { min-width:0; max-width:160px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .preview-avatar { display:grid; place-items:center; width:32px; height:32px; border-radius:50%; background:var(--color-surface-subtle); font-weight:600; }
    .account-panel { position:absolute; top:calc(100% + 8px); right:0; width:272px; max-width:calc(100vw - 32px); padding:8px; border:1px solid var(--color-border); border-radius:12px; background:var(--color-surface); box-shadow:var(--shadow-popover); z-index:30; }
    .account-panel > p { margin:8px 8px 12px; color:var(--color-text-secondary); }
    .who { display:flex; align-items:center; gap:12px; padding:8px 8px 12px; border-bottom:1px solid var(--color-border); margin-bottom:4px; }
    .who div { display:grid; min-width:0; } .who strong { font-size:14px; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .who span { font-size:12px; color:var(--color-text-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .menu { margin:0; padding:0; list-style:none; }
    .menu a, .menu button { display:flex; align-items:center; gap:10px; width:100%; min-height:40px; padding:8px; border:0; border-radius:8px; background:transparent;
      color:var(--color-text); font:400 14px var(--font); text-decoration:none; text-align:left; cursor:pointer; }
    .menu a:hover, .menu button:hover { background:var(--color-surface-subtle); }
    .menu a:focus-visible, .menu button:focus-visible { outline:none; box-shadow:var(--ring-focus); }
    .menu .separator { margin-top:4px; padding-top:4px; border-top:1px solid var(--color-border); } .menu .danger { color:var(--color-danger); }
    .menu-trigger { display:none; }
    .skip { position:fixed; top:8px; left:8px; z-index:200; padding:12px 16px; background:var(--color-surface); color:var(--color-accent-ink); border:1px solid var(--color-focus); border-radius:8px; transform:translateY(-150%); }
    .skip:focus { transform:none; }
    @media(max-width:1199px) { :host { grid-template-columns:minmax(0,1fr); } .rail { display:none; } .menu-trigger { display:inline-flex; } }
    @media(max-width:767px) { h1 { font-size:24px; line-height:32px; } .page-heading { align-items:flex-start; flex-direction:column; gap:8px; } nav { font-size:12px; gap:8px; } nav a,nav span[aria-hidden] { display:none; } .account-name { display:none; } }
  `],
})
export class PcwShellComponent {
  protected readonly nav=inject(PcwNavigationService);
  private readonly router=inject(Router); private readonly auth=inject(AuthService); private readonly confirm=inject(ConfirmService);
  protected readonly access=inject(AccessService);
  protected readonly context=signal({key:'dashboard',title:'Dashboard',admin:false});
  protected readonly preview=signal(false); protected readonly prefix=computed(()=>this.preview()?'/development':'');
  protected readonly navOpen=signal(false); protected readonly accountOpen=signal(false); protected readonly passwordOpen=signal(false);
  protected readonly theme=inject(ThemeService); private readonly inbox=inject(NotificationInboxService);
  protected readonly role=computed(()=>this.preview()?this.nav.previewRole():this.access.roles().includes('SUPER_ADMIN')?'SUPER_ADMIN':this.access.roles().includes('DATA_ENTRY')?'DATA_ENTRY':null);
  private readonly navPermission:Record<string,string | string[]>={rentals:'can_view_rentals','work-logs':'can_view_workdays',breakdowns:'can_view_breakdowns',maintenance:'can_view_maintenance',
    equipment:'can_view_equipments',customers:'can_view_customers',operators:'can_view_operators',currencies:'can_view_currencies',
    'system-settings':CONFIGURATION_PERMISSIONS,workflows:WORKFLOW_PERMISSIONS,users:'can_view_users',roles:'can_view_roles',
    audit:['can_view_audit_logs','can_view_endpoint_logs','can_view_login_history']};
  protected readonly modules=computed(()=>[
    ...this.nav.modules().map(module=>({...module,children:module.children?.filter(child=>this.canNavigate(child.key))}))
      .filter(module=>this.canNavigate(module.key) && (!module.children || module.children.length>0)),
    ...(this.preview()?[{key:'components',label:'Component previews',icon:'settings'}]:[]),
  ]);
  protected readonly accountName=computed(()=>this.preview()?'Preview account':this.access.displayName());
  protected readonly shortName=computed(()=>this.preview()?'Preview':this.access.shortName());
  private canNavigate(key: string): boolean {
    const permission = this.navPermission[key];
    if (this.preview() || !permission) return true;

    const permissions = Array.isArray(permission) ? permission : [permission];
    return permissions.some(value => this.access.can(value));
  }

  constructor() {
    this.syncRoute();
    if(!this.preview())void this.access.ensureLoaded();
    this.router.events.pipe(filter(event=>event instanceof NavigationEnd),takeUntilDestroyed(inject(DestroyRef))).subscribe(()=>{
      this.syncRoute(); this.navOpen.set(false); this.accountOpen.set(false);
    });
  }
  private syncRoute():void {
    let route=this.router.routerState.snapshot.root; while(route.firstChild)route=route.firstChild;
    this.preview.set(this.router.url.startsWith('/development/'));
    this.context.set({key:route.data['navKey'] || 'dashboard',title:route.data['title'] || 'Portico',admin:!!route.data['admin']});
  }
  protected changePreviewRole():void {
    this.nav.previewRole.set(this.role()==='SUPER_ADMIN'?'DATA_ENTRY':'SUPER_ADMIN'); this.accountOpen.set(false);
    document.querySelector<HTMLElement>('.account-trigger')?.focus();
    if(this.context().admin && this.role()!=='SUPER_ADMIN')void this.router.navigateByUrl('/development/dashboard');
  }
  protected openChangePassword():void { this.accountOpen.set(false); this.passwordOpen.set(true); }
  protected retryAccess():void { void this.access.ensureLoaded(); }
  protected focusMain(event:Event):void { event.preventDefault(); document.getElementById('main-content')?.focus(); }
  protected async signOut():Promise<void> {
    this.accountOpen.set(false);
    document.querySelector<HTMLElement>('.account-trigger')?.focus();
    if(await this.confirm.ask({title:'Sign out of Portico?',message:'You will need to sign in again to continue.',confirmLabel:'Sign out'})){
      this.inbox.stop(); await this.auth.logout(); this.access.clear();
    }
  }
  @HostListener('document:keydown.escape') closeAccount():void {
    if(this.accountOpen()) { this.accountOpen.set(false); document.querySelector<HTMLElement>('.account-trigger')?.focus(); }
  }
  @HostListener('document:click',['$event']) clickAway(event:MouseEvent):void {
    if(!(event.target as HTMLElement).closest('.account'))this.accountOpen.set(false);
  }
}
