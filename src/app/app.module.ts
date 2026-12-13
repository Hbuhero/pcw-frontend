import {IconService} from './services/icon.service';
import {DIALOG_DEFAULTS} from './services/dialog.service';
import {MAT_DIALOG_DEFAULT_OPTIONS} from '@angular/material/dialog';
import {inject, isDevMode, NgModule, provideAppInitializer} from '@angular/core';
import {BrowserModule} from '@angular/platform-browser';
import {AppRoutingModule} from './app-routing.module';
import {AppComponent} from './app.component';
import {provideAnimationsAsync} from '@angular/platform-browser/animations/async';
import {SharedModule} from './shared/shared.module';
import {StoreModule} from '@ngrx/store';
import {metaReducers, reducers} from './store';
import {StoreDevtoolsModule} from '@ngrx/store-devtools';
import {EffectsModule} from '@ngrx/effects';
import {StoreItemEffects} from './store/entities/store-item/store-item.effects';
import {MAT_DATE_LOCALE} from '@angular/material/core';
import {HTTP_INTERCEPTORS, HttpClient, provideHttpClient, withInterceptorsFromDi} from '@angular/common/http';
import {AuthInterceptor} from './guards/auth-interceptor';
import {GraphQLModule} from './graphql.module';
import {NgxPermissionsModule, NgxPermissionsService} from 'ngx-permissions';
import {TranslateHttpLoader} from '@ngx-translate/http-loader';
import {MissingTranslationHandler, TranslateLoader, TranslateModule} from '@ngx-translate/core';
import {ReadableKeyHandler} from './services/readable-key.handler';
import {CONFIGURATION_TOKEN} from './app.tokens';
import {ProfileService} from './services/profile.service';
import {AuthService} from './services/auth.service';
import {InactivityTimerService} from './services/inactivity-timer.service';
import {provideNgxMask} from 'ngx-mask';
import {DatePipe} from '@angular/common';
import {LoadingBarHttpClientModule} from '@ngx-loading-bar/http-client';
import {LoadingBarModule} from '@ngx-loading-bar/core';
import {FormsModule} from '@angular/forms';
import {LoaderComponent} from './shared/components/loader/loader.component';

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
    // No root effects; Actions is still provided for services that react to sessionEnded.
    EffectsModule.forRoot([StoreItemEffects]),
    GraphQLModule,
    NgxPermissionsModule.forRoot(),
    TranslateModule.forRoot({
      // Static files (assets/i18n/<lang>.json): the backend has no translation API.
      defaultLanguage: 'en',
      missingTranslationHandler: {provide: MissingTranslationHandler, useClass: ReadableKeyHandler},
      loader: {
        provide: TranslateLoader,
        useFactory: (http: HttpClient) => new TranslateHttpLoader(http, './assets/i18n/', '.json'),
        deps: [HttpClient]
      }
    }),
    FormsModule,
    LoaderComponent,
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
    provideAppInitializer(() => inject(IconService).register()),
    {provide: MAT_DIALOG_DEFAULT_OPTIONS, useValue: DIALOG_DEFAULTS},
    provideAppInitializer(() => {
      const auth = inject(AuthService), profileService = inject(ProfileService), inactivity = inject(InactivityTimerService);
      if (!auth.alreadyLoggedIn()) return;
      inactivity.startTimer();
      // Load who the person is before the first route renders, but never block start-up on a slow server.
      return Promise.race([profileService.ensureLoaded(), new Promise<void>(resolve => setTimeout(resolve, 6000))]);
    }),
    provideHttpClient(withInterceptorsFromDi())
  ],
  bootstrap: [AppComponent]
})
export class AppModule {
}
