import {inject, isDevMode} from '@angular/core';
import {CanActivateFn, Router} from '@angular/router';
import {map,take} from 'rxjs';
import {AuthService} from '../../services/auth.service';
import {AuthUserProfile} from '../../store/entities/uaa/auth-user.model';
import {PcwNavigationService, PcwRole} from './pcw-navigation.service';

/** Exact role codes; unknown roles get no write/admin affordances. Admin wins over operational roles. */
export function pcwRole(profile:AuthUserProfile | null):PcwRole | null {
  const codes=(profile?.role || []).flatMap(role=>[role.code,role.name]).filter(Boolean)
    .map(code=>code!.trim().toUpperCase().replace(/[ -]+/g,'_'));
  return codes.includes('SUPER_ADMIN') ? 'SUPER_ADMIN' : codes.includes('DATA_ENTRY') ? 'DATA_ENTRY' : null;
}
export const developmentGuard:CanActivateFn=()=>isDevMode() || inject(Router).createUrlTree(['/dashboard']);
export const adminGuard:CanActivateFn=(_route,state)=>{
  const router=inject(Router);
  if(isDevMode() && state.url.startsWith('/development/')) {
    return inject(PcwNavigationService).previewRole()==='SUPER_ADMIN' || router.createUrlTree(['/development/dashboard']);
  }
  return inject(AuthService).user$.pipe(take(1),map(profile=>pcwRole(profile)==='SUPER_ADMIN' || router.createUrlTree(['/dashboard'])));
};
