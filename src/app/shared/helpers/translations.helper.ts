import {TranslatePipe, TranslateService} from '@ngx-translate/core';
import {ChangeDetectorRef} from "@angular/core";

export function getTranslationFromPipe(translateService: TranslateService, changeDetectorRef: ChangeDetectorRef, queryString: string){
  return new TranslatePipe(translateService, changeDetectorRef).transform('license-application.resubmit-form-title')
}
