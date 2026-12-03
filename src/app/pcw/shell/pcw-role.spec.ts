import {ActivatedRouteSnapshot,Router,RouterStateSnapshot} from '@angular/router';
import {AuthService} from '../../services/auth.service';
import {AfterLoginGuard} from '../../guards/after-login.guard';

describe('Authenticated routes',()=>{
  it('protects direct and child routes through existing authentication',()=>{
    const auth={alreadyLoggedIn:()=>false},router={createUrlTree:jasmine.createSpy().and.returnValue('login-tree')};
    const guard=new AfterLoginGuard(auth as unknown as AuthService,router as unknown as Router);
    expect(guard.canActivate({} as ActivatedRouteSnapshot,{} as RouterStateSnapshot)).toBe('login-tree' as never);
    expect(guard.canActivateChild({} as ActivatedRouteSnapshot,{} as RouterStateSnapshot)).toBe('login-tree' as never);
  });
});
