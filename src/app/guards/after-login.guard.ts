import {Injectable} from '@angular/core';
import {ActivatedRouteSnapshot, CanActivate, CanActivateChild, Router, RouterStateSnapshot, UrlTree} from '@angular/router';
import {Observable} from 'rxjs';
import {AuthService} from "../services/auth.service";

@Injectable({
  providedIn: 'root'
})
export class AfterLoginGuard implements CanActivate, CanActivateChild {
  canActivateChild(route:ActivatedRouteSnapshot,state:RouterStateSnapshot) { return this.canActivate(route,state); }


  constructor(private auth: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot):
    Observable<boolean | UrlTree> |
    Promise<boolean | UrlTree> | boolean | UrlTree {
    return this.auth.alreadyLoggedIn() ? true : this.router.createUrlTree(['/login']);
  }
}
