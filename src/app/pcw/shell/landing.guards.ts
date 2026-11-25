import {inject} from '@angular/core';
import {CanActivateFn, Router} from '@angular/router';
import {PcwAccessService} from '../data/pcw-access.service';

/** Temporary role whose holders land on the sample back-office page (see backend apps/dashboard/permissions.py). */
export const BACKOFFICE_ROLE = 'BACKOFFICE';

async function isBackoffice(): Promise<boolean> {
  const access = inject(PcwAccessService);
  await access.ensureLoaded();
  return access.roles().includes(BACKOFFICE_ROLE);
}

/** Operations screens: back-office accounts are sent to their own page; everyone else continues. */
export const operationsGuard: CanActivateFn = async () => {
  const router = inject(Router);
  return (await isBackoffice()) ? router.createUrlTree(['/backoffice']) : true;
};

/** Back-office page: only for back-office accounts; other roles go to the normal dashboard. */
export const backofficeGuard: CanActivateFn = async () => {
  const router = inject(Router);
  return (await isBackoffice()) || router.createUrlTree(['/dashboard']);
};
