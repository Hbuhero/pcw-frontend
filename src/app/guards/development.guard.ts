import {inject, isDevMode} from '@angular/core';
import {CanActivateFn, Router} from '@angular/router';

/** The /development previews exist only in development builds. */
export const developmentGuard:CanActivateFn=()=>isDevMode() || inject(Router).createUrlTree(['/dashboard']);
