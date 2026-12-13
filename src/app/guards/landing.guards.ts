import {inject} from '@angular/core';
import {CanActivateFn, Router} from '@angular/router';
import {AuthService} from '../services/auth.service';
import {ProfileService} from '../services/profile.service';

/** Temporary role whose holders land on the sample back-office page (see backend apps/dashboard/permissions.py). */
export const BACKOFFICE_ROLE = 'BACKOFFICE';

/** Operations screens: back-office accounts are sent to their own page; everyone else continues. */
export const operationsGuard: CanActivateFn = async () => {
  const router = inject(Router);
  const profileService = inject(ProfileService);
  const auth = inject(AuthService);
  await profileService.ensureLoaded();
  return auth.hasPermission(BACKOFFICE_ROLE) ? router.createUrlTree(['/backoffice']) : true;
};

/** Back-office page: only for back-office accounts; other roles go to the normal dashboard. */
export const backofficeGuard: CanActivateFn = async () => {
  const router = inject(Router);
  const profileService = inject(ProfileService);
  const auth = inject(AuthService);
  await profileService.ensureLoaded();
  return auth.hasPermission(BACKOFFICE_ROLE) || router.createUrlTree(['/dashboard']);
};
