import {ChangeDetectionStrategy, Component, computed, DestroyRef, HostListener, inject, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {NavigationEnd,Router,RouterLink,RouterOutlet} from '@angular/router';
import {filter} from 'rxjs';
import {SidebarComponent,TopBarComponent} from '../../shared/ui/navigation/navigation.components';
import {ButtonComponent,IconButtonComponent} from '../../shared/ui/actions/actions.components';
import {DrawerComponent,ConfirmService} from '../../shared/ui/overlays/overlays.components';
import {AuthService} from '../../services/auth.service';
import {PcwNavigationService} from './pcw-navigation.service';
import {PcwAccessService} from '../data/pcw-access.service';
@Component({
  selector:'pcw-shell',standalone:true,
  imports:[RouterLink,RouterOutlet,SidebarComponent,TopBarComponent,IconButtonComponent,ButtonComponent,DrawerComponent],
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
        <div class="account">
          <button type="button" class="account-trigger" [attr.title]="accountName() + ' · ' + roleLabel()" [attr.aria-expanded]="accountOpen()" aria-controls="account-menu"
            (click)="accountOpen.set(!accountOpen())"><span>{{ accountName() }}<small>{{ roleLabel() }}</small></span><span aria-hidden="true">⌄</span></button>
          @if (accountOpen()) {
            <div id="account-menu" class="account-panel">
              @if (preview()) {
                <p>Development-only role preview</p>
                <ea-button variant="secondary" (pressed)="changePreviewRole()">{{ role() === 'SUPER_ADMIN' ? 'Show data-entry view' : 'Show super-admin view' }}</ea-button>
              } @else {
                <p>{{ accountName() }}</p><ea-button variant="secondary" (pressed)="signOut()">Sign out</ea-button>
              }
            </div>
          }
        </div>
      </ea-top-bar>
      <main id="main-content" tabindex="-1">
        @if (preview()) { <div class="preview-note">Development preview · Fictional data · No persistence</div> }
        @if (!preview() && access.error()) { <div class="access-error" role="alert">{{ access.error() }} <ea-button variant="ghost" (pressed)="retryAccess()">Retry access check</ea-button></div> }
        <div class="page-heading"><h1>{{ context().title }}</h1></div>
        <router-outlet/>
      </main>
    </div>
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
    .account { position:relative; } .account-trigger { display:flex; gap:12px; align-items:center; min-height:44px; border:0; border-radius:8px; background:white; padding:4px 8px; color:var(--color-text); text-align:left; font:500 14px var(--font); cursor:pointer; }
    .account-trigger > span:first-child { min-width:0; max-width:200px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    small { display:block; font-size:12px; font-weight:400; color:var(--color-text-secondary); }
    .account-panel { position:absolute; top:calc(100% + 8px); right:0; width:248px; max-width:calc(100vw - 32px); padding:16px; border:1px solid var(--color-border); border-radius:12px; background:white; box-shadow:var(--shadow-popover); z-index:30; }
    .account-panel p { margin:0 0 12px; color:var(--color-text-secondary); } .menu-trigger { display:none; }
    .skip { position:fixed; top:8px; left:8px; z-index:200; padding:12px 16px; background:white; color:var(--color-accent-ink); border:1px solid var(--color-focus); border-radius:8px; transform:translateY(-150%); }
    .skip:focus { transform:none; }
    @media(max-width:1199px) { :host { grid-template-columns:minmax(0,1fr); } .rail { display:none; } .menu-trigger { display:inline-flex; } }
    @media(max-width:767px) { h1 { font-size:24px; line-height:32px; } .page-heading { align-items:flex-start; flex-direction:column; gap:8px; } nav { font-size:12px; gap:8px; } nav a,nav span[aria-hidden] { display:none; } .account-trigger { font-size:12px; max-width:154px; } }
  `],
})
export class PcwShellComponent {
  protected readonly nav=inject(PcwNavigationService);
  private readonly router=inject(Router); private readonly auth=inject(AuthService); private readonly confirm=inject(ConfirmService);
  protected readonly access=inject(PcwAccessService);
  protected readonly context=signal({key:'dashboard',title:'Dashboard',admin:false});
  protected readonly preview=signal(false); protected readonly prefix=computed(()=>this.preview()?'/development':'');
  protected readonly navOpen=signal(false); protected readonly accountOpen=signal(false);
  protected readonly role=computed(()=>this.preview()?this.nav.previewRole():this.access.roles().includes('SUPER_ADMIN')?'SUPER_ADMIN':this.access.roles().includes('DATA_ENTRY')?'DATA_ENTRY':null);
  private readonly navPermission:Record<string,string | string[]>={rentals:'can_view_rentals','work-logs':'can_view_workdays',breakdowns:'can_view_breakdowns',maintenance:'can_view_maintenance',
    equipment:'can_view_equipments',customers:'can_view_customers',operators:'can_view_operators',currencies:'can_view_currencies','cash-accounts':'can_view_cash_accounts',
    'system-settings':['can_view_currencies','can_view_work_categories']};
  protected readonly modules=computed(()=>[
    ...this.nav.modules().map(module=>({...module,children:module.children?.filter(child=>this.canNavigate(child.key))}))
      .filter(module=>this.canNavigate(module.key) && (!module.children || module.children.length>0)),
    ...(this.preview()?[{key:'components',label:'Component previews',icon:'settings'}]:[]),
  ]);
  protected readonly accountName=computed(()=>this.preview()?'Preview account':this.access.displayName());
  protected readonly roleLabel=computed(()=>this.preview()?(this.role()==='SUPER_ADMIN'?'Super admin':'Data entry'):(this.access.roles()[0] || 'Staff'));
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
  protected retryAccess():void { void this.access.ensureLoaded(); }
  protected focusMain(event:Event):void { event.preventDefault(); document.getElementById('main-content')?.focus(); }
  protected async signOut():Promise<void> {
    this.accountOpen.set(false);
    document.querySelector<HTMLElement>('.account-trigger')?.focus();
    if(await this.confirm.ask({title:'Sign out of Portico?',message:'You will need to sign in again to continue.',confirmLabel:'Sign out'})){
      await this.auth.logout(); this.access.clear();
    }
  }
  @HostListener('document:keydown.escape') closeAccount():void {
    if(this.accountOpen()) { this.accountOpen.set(false); document.querySelector<HTMLElement>('.account-trigger')?.focus(); }
  }
  @HostListener('document:click',['$event']) clickAway(event:MouseEvent):void {
    if(!(event.target as HTMLElement).closest('.account'))this.accountOpen.set(false);
  }
}
