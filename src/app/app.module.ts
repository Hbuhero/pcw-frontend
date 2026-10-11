import {inject, isDevMode, NgModule, provideAppInitializer} from '@angular/core';
import {BrowserModule} from '@angular/platform-browser';
import {AppRoutingModule} from './app-routing.module';
import {AppComponent} from './app.component';
import {provideAnimationsAsync} from '@angular/platform-browser/animations/async';
import {SharedModule} from './shared/shared.module';
import {StoreModule} from '@ngrx/store';
import {metaReducers, reducers} from './store';
import {StoreDevtoolsModule} from '@ngrx/store-devtools';
import {effects} from './store/effects';
import {EffectsModule} from '@ngrx/effects';
import {MAT_DATE_LOCALE} from '@angular/material/core';
import {HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi} from '@angular/common/http';
import {AuthInterceptor} from './guards/auth-interceptor';
import {GraphQLModule} from './graphql.module';
import {NgxPermissionsModule, NgxPermissionsService} from 'ngx-permissions';
import {TranslateLoader, TranslateModule} from '@ngx-translate/core';
import {CONFIGURATION_TOKEN} from './app.tokens';
import {InitTranslationService} from './services/init-translation.service';
import {UserManagementService} from './services/user-management.service';
import {provideNgxMask} from 'ngx-mask';
import {DatePipe} from '@angular/common';
import {LoadingBarHttpClientModule} from '@ngx-loading-bar/http-client';
import {LoadingBarModule} from '@ngx-loading-bar/core';
import {FormsModule} from '@angular/forms';
import {CustomTranslateLoader} from './services/custom-translate-loader';
import {Apollo} from 'apollo-angular';
import {ConfirmHostComponent, LoaderComponent} from './shared/ui';

@NgModule({
  declarations: [
    AppComponent,
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    LoadingBarHttpClientModule,
    LoadingBarModule,
    SharedModule,
    StoreModule.forRoot(reducers, {
      metaReducers,
      runtimeChecks: {
        strictStateSerializability: false,
        strictActionSerializability: false,
        strictStateImmutability: true,
        strictActionImmutability: true,
        strictActionWithinNgZone: true,
        strictActionTypeUniqueness: true,
      }
    }),
    StoreDevtoolsModule.instrument({
      maxAge: 25,
      logOnly: !isDevMode(),
      autoPause: true,
      trace: false,
      traceLimit: 75,
    }),
    EffectsModule.forRoot(effects),
    GraphQLModule,
    NgxPermissionsModule.forRoot(),
    TranslateModule.forRoot({
      loader: {
        provide: TranslateLoader,
        useClass: CustomTranslateLoader,
        deps: [Apollo]
      }
    }),
    FormsModule,
    LoaderComponent,
    ConfirmHostComponent,
  ],
  providers: [
    DatePipe,
    provideAnimationsAsync(),

    provideNgxMask(),
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true,
    },
    {
      provide: CONFIGURATION_TOKEN,
      useValue: 'to be used later for translation storage and use translation on components',
      multi: true
    },
    {provide: MAT_DATE_LOCALE, useValue: 'en-GB'},
    NgxPermissionsService,
    provideAppInitializer(() => {
      const initializerFn = ((uaaService: UserManagementService, initTranslationService: InitTranslationService) => {
        return (async () => {
          // await initTranslationService.initTranslations();
          // Never let a slow/stuck auth check block app bootstrap indefinitely.
          const timeout = new Promise<void>((resolve) => setTimeout(resolve, 6000));
          await Promise.race([uaaService.authRole(), timeout]);
        });
      })
      (inject(UserManagementService),
        inject(InitTranslationService));
      return initializerFn();
    }),
    provideHttpClient(withInterceptorsFromDi())
  ],
  bootstrap: [AppComponent]
})
export class AppModule {
}
