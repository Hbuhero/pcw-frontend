import {platformBrowserDynamic} from '@angular/platform-browser-dynamic';

import {AppModule} from './app/app.module';

// // TODO: Remove delay — preview loading screen only
// setTimeout(() => {
platformBrowserDynamic().bootstrapModule(AppModule)
  .catch(err => {
    console.error(err);
    window.dispatchEvent(new CustomEvent('app-bootstrap-error'));
  });
// }, 5000000000000);



