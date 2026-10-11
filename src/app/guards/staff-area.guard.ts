import {inject} from '@angular/core';
import {CanActivateFn, Router} from '@angular/router';
import {StorageService} from '../services/storage.service';
import {AccountTypeEnum} from '../common/interfaces/global-interfaces';
import {hasStaffRole} from '../shared/helpers/permissions.helper';
import {UserProfileModel} from '../store/entities/system-configurations/user-role/user-role.model';

/**
 * Guards the admin panel. A GOV account gets in, and so does anyone holding an
 * internal role, because staff such as a marketing officer can sign in with a
 * TOURIST account type while still carrying TTB_ roles.
 */
export const staffAreaGuard = (): CanActivateFn => {
  return () => {
    const router = inject(Router);
    const storageService = inject(StorageService);

    const userType = storageService.get('userType') as AccountTypeEnum;
    const user = storageService.get('userProfile') as UserProfileModel;

    if (userType === AccountTypeEnum.GOV || hasStaffRole(user)) {
      return true;
    }

    return router.createUrlTree(['/not-allowed']);
  };
};
