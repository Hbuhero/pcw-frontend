import {inject} from '@angular/core';
import {CanActivateFn, Router} from '@angular/router';
import {AccessService} from '../services/access.service';

/**
 * `data.permission`: one code or a list (any of them). Without it the route is open to every
 * signed-in person. A refusal lands on the not-allowed page rather than silently on the dashboard,
 * so a deep link someone was sent explains itself.
 */
export const permissionGuard: CanActivateFn = async route => {
  const access = inject(AccessService), router = inject(Router);
  await access.ensureLoaded();
  const required = route.data['permission'] as string | string[] | undefined;
  if (!required) return true;
  const codes = Array.isArray(required) ? required : [required];
  return access.canAny(codes) || router.createUrlTree(['/not-allowed']);
};

/**
 * A restricted session (password change or two-factor enrolment required, or new terms to accept)
 * may only finish that step: the backend refuses everything else with 8015/8016.
 */
export const restrictedSessionGuard: CanActivateFn = async () => {
  const access = inject(AccessService), router = inject(Router);
  await access.ensureLoaded();
  return !access.restricted() || router.createUrlTree(['/auth/complete']);
};
