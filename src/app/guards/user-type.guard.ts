// guards/user-type.guard.ts
import {inject} from '@angular/core';
import {CanActivateFn, Router} from '@angular/router';
import {StorageService} from '../services/storage.service';
import {AccountTypeEnum} from "../common/interfaces/global-interfaces";

export const userTypeGuard = (allowedTypes: AccountTypeEnum[]): CanActivateFn => {
  return () => {
    const router = inject(Router);
    const storageService = inject(StorageService);

    const userType = storageService.get('userType') as AccountTypeEnum;

    if (allowedTypes.includes(userType)) {
      return true;
    }

    return router.createUrlTree(['/not-allowed']);
  };
};
