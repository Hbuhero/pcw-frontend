import {ChangeDetectionStrategy, Component, computed, DestroyRef, HostListener, inject, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {NavigationEnd,Router,RouterLink,RouterOutlet} from '@angular/router';
import {filter} from 'rxjs';
import {SidebarComponent,TopBarComponent} from '../../shared/ui/navigation/navigation.components';
import {ButtonComponent,IconButtonComponent} from '../../shared/ui/actions/actions.components';
import {DrawerComponent,ConfirmService} from '../../shared/ui/overlays/overlays.components';
import {AuthService} from '../../services/auth.service';
import {PcwNavigationService} from '../pcw-navigation.service';
import {AccessService} from '../../services/access.service';
import {IconComponent} from '../../shared/ui/core/icon.component';
import {ThemeService} from '../../services/theme.service';
import {NotificationInboxService} from '../../services/notification-inbox.service';
import {NotificationBellComponent} from '../account/notification-bell/notification-bell.component';
import {UserAvatarComponent} from '../account/user-avatar/user-avatar.component';
import {ChangePasswordDialogComponent} from '../account/change-password-dialog/change-password-dialog.component';
import {CONFIGURATION_PERMISSIONS} from '../../modules/system-configuration/sections';
import {WORKFLOW_PERMISSIONS} from '../../shared/domain/workflow';
@Component({
  selector:'pcw-shell',standalone:true,
  imports:[RouterLink,RouterOutlet,SidebarComponent,TopBarComponent,IconButtonComponent,ButtonComponent,DrawerComponent,IconComponent,
    NotificationBellComponent,UserAvatarComponent,ChangePasswordDialogComponent],
  changeDetection:ChangeDetectionStrategy.OnPush,
  templateUrl: './pcw-shell.component.html',
  styleUrl: './pcw-shell.component.scss',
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
