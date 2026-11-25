import {TestBed} from '@angular/core/testing';
import {ActivatedRouteSnapshot,Router,RouterStateSnapshot} from '@angular/router';
import {firstValueFrom,isObservable,of} from 'rxjs';
import {AuthService} from '../../services/auth.service';
import {AfterLoginGuard} from '../../guards/after-login.guard';
import {adminGuard,pcwRole} from './pcw-role';
import {AuthUserProfile} from '../../store/entities/uaa/auth-user.model';
const profile=(codes:string[])=>({role:codes.map(code=>({code}))} as AuthUserProfile);
describe('Guide role restrictions',()=>{
  it('does not give an unknown role operational access',()=>{expect(pcwRole(null)).toBeNull();expect(pcwRole(profile(['ADMIN']))).toBeNull();});
  it('maps exact role names/codes and admin wins over data entry',()=>{expect(pcwRole(profile(['DATA_ENTRY']))).toBe('DATA_ENTRY');expect(pcwRole(profile(['data entry','SUPER_ADMIN']))).toBe('SUPER_ADMIN');});
  it('protects direct and child routes through existing authentication',()=>{
    const auth={alreadyLoggedIn:()=>false},router={createUrlTree:jasmine.createSpy().and.returnValue('login-tree')};
    const guard=new AfterLoginGuard(auth as unknown as AuthService,router as unknown as Router);
    expect(guard.canActivate({} as ActivatedRouteSnapshot,{} as RouterStateSnapshot)).toBe('login-tree' as never);
    expect(guard.canActivateChild({} as ActivatedRouteSnapshot,{} as RouterStateSnapshot)).toBe('login-tree' as never);
  });
  it('denies a data-entry direct admin route',async()=>{
    const router={createUrlTree:jasmine.createSpy().and.returnValue('overview-tree')};
    TestBed.configureTestingModule({providers:[{provide:AuthService,useValue:{user$:of(profile(['DATA_ENTRY']))}},{provide:Router,useValue:router}]});
    const result=TestBed.runInInjectionContext(()=>adminGuard({} as ActivatedRouteSnapshot,{url:'/settings'} as RouterStateSnapshot));
    expect(isObservable(result)?await firstValueFrom(result):result).toBe('overview-tree' as never);
  });
  it('permits super-admin direct administration',async()=>{
    TestBed.configureTestingModule({providers:[{provide:AuthService,useValue:{user$:of(profile(['SUPER_ADMIN']))}},{provide:Router,useValue:{createUrlTree:()=>null}}]});
    const result=TestBed.runInInjectionContext(()=>adminGuard({} as ActivatedRouteSnapshot,{url:'/users'} as RouterStateSnapshot));
    expect(isObservable(result)?await firstValueFrom(result):result).toBeTrue();
  });
});
