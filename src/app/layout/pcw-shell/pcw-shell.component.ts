import {ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {MatIconButton, MatButton} from '@angular/material/button';
import {MatDivider} from '@angular/material/divider';
import {MatIcon} from '@angular/material/icon';
import {MatMenu, MatMenuItem, MatMenuTrigger} from '@angular/material/menu';
import {MatTooltip} from '@angular/material/tooltip';
import {NavigationEnd, Router, RouterLink, RouterOutlet} from '@angular/router';
import {filter} from 'rxjs';
import {AuthService} from '../../services/auth.service';
import {AccessService} from '../../services/access.service';
import {DialogService} from '../../services/dialog.service';
import {ThemeService} from '../../services/theme.service';
import {NotificationInboxService} from '../../services/notification-inbox.service';
import {PcwNavigationService} from '../pcw-navigation.service';
import {SidebarComponent} from '../sidebar/sidebar.component';
import {NavigationSheetComponent, NavigationSheetData} from '../navigation-sheet/navigation-sheet.component';
import {NotificationBellComponent} from '../account/notification-bell/notification-bell.component';
import {UserAvatarComponent} from '../account/user-avatar/user-avatar.component';
import {ChangePasswordComponent} from '../../modules/account/my-profile/change-password/change-password.component';
import {CONFIGURATION_PERMISSIONS} from '../../modules/system-configuration/sections';
import {WORKFLOW_PERMISSIONS} from '../../shared/domain/workflow';
@Component({
  selector:'pcw-shell',standalone:true,
  imports:[RouterLink,RouterOutlet,MatIconButton,MatButton,MatIcon,MatMenu,MatMenuItem,MatMenuTrigger,MatDivider,MatTooltip,
    SidebarComponent,NotificationBellComponent,UserAvatarComponent],
  changeDetection:ChangeDetectionStrategy.OnPush,
  templateUrl: './pcw-shell.component.html',
  styleUrl: './pcw-shell.component.scss',
})
export class PcwShellComponent {
  protected readonly nav=inject(PcwNavigationService);
  private readonly router=inject(Router); private readonly auth=inject(AuthService); private readonly dialog=inject(DialogService);
  protected readonly access=inject(AccessService);
  protected readonly context=signal({key:'dashboard',title:'Dashboard',admin:false});
  protected readonly preview=signal(false); protected readonly prefix=computed(()=>this.preview()?'/development':'');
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
      this.syncRoute();
    });
  }
  private syncRoute():void {
    let route=this.router.routerState.snapshot.root; while(route.firstChild)route=route.firstChild;
    this.preview.set(this.router.url.startsWith('/development/'));
    this.context.set({key:route.data['navKey'] || 'dashboard',title:route.data['title'] || 'Portico',admin:!!route.data['admin']});
  }
  protected changePreviewRole():void {
    this.nav.previewRole.set(this.role()==='SUPER_ADMIN'?'DATA_ENTRY':'SUPER_ADMIN');
    if(this.context().admin && this.role()!=='SUPER_ADMIN')void this.router.navigateByUrl('/development/dashboard');
  }
  protected readonly themeLabel=computed(()=>this.theme.isDark()?'Switch to light theme':'Switch to dark theme');
  protected openNavigation():void {
    void this.dialog.sheet<void,NavigationSheetData>({component:NavigationSheetComponent,side:'left',width:'280px',disableClose:false,
      data:{modules:this.modules(),prefix:this.prefix(),active:this.context().key}});
  }
  protected changePassword():void { this.dialog.openModal({component:ChangePasswordComponent,width:'460px'}); }
  protected retryAccess():void { void this.access.ensureLoaded(); }
  protected focusMain(event:Event):void { event.preventDefault(); document.getElementById('main-content')?.focus(); }
  protected async signOut():Promise<void> {
    if(await this.dialog.confirmation({title:'Sign out of Portico?',message:'You will need to sign in again to continue.',confirmLabel:'Sign out'})){
      this.inbox.stop(); await this.auth.logout(); this.access.clear();
    }
  }
}
