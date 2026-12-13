import {inject} from '@angular/core';
import {CanActivateFn, Router} from '@angular/router';
import {AuthService} from '../services/auth.service';
import {ProfileService} from '../services/profile.service';

/**
 * `data.permission`: one code or a list (any of them). Without it the route is open to every
 * signed-in person. A refusal lands on the not-allowed page rather than silently on the dashboard,
 * so a deep link someone was sent explains itself.
 */
export const permissionGuard: CanActivateFn = async route => {
  const router = inject(Router);
  const profileService = inject(ProfileService);
  const auth = inject(AuthService);
  await profileService.ensureLoaded();
  const required = route.data['permission'] as string | string[] | undefined;
  if (!required) return true;
  return auth.hasPermission(required) || router.createUrlTree(['/not-allowed']);
};
