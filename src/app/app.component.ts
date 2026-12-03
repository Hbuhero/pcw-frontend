import {Component, HostListener, inject, OnDestroy, OnInit} from '@angular/core';
import {NavigationEnd, NavigationError, RouteConfigLoadEnd, RouteConfigLoadStart, Router} from "@angular/router";
import {routeAnimations} from "./shared/animations/router-animation";
import {TranslateService} from "@ngx-translate/core";
import {Observable} from "rxjs";
import {InactivityTimerService} from "./services/inactivity-timer.service";
import {DarkModeService} from "./services/dark-mode.service";

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrl: './app.component.scss',
    animations: [routeAnimations],
    standalone: false
})
export class AppComponent implements OnInit, OnDestroy {

  title = 'Portico Construction Works';
  /** Instantiated at boot so the stored theme is applied to <html data-theme>. */
  readonly theme = inject(DarkModeService);

  loadingRoute: boolean;
  translate = inject(TranslateService);
  translations: Observable<any>;

  constructor(
    private router: Router,
    private inactivityTimerService: InactivityTimerService,
  ) {
    this.translate.use(localStorage.getItem('lang') || 'en');
  }

  ngOnInit(): void {
    this.router.events.subscribe((event) => {
      if (event instanceof RouteConfigLoadStart) {
        this.loadingRoute = true;
      } else if (event instanceof RouteConfigLoadEnd) {
        this.loadingRoute = false;
      } else if (event instanceof NavigationError) {
        this.loadingRoute = false;
        const isChunkError =
          event.error?.message?.includes('dynamically imported module') ||
          event.error?.name === 'ChunkLoadError';
        if (isChunkError) {
          window.location.assign(event.url);
        }
      } else if (event instanceof NavigationEnd) {
        requestAnimationFrame(() => {
          window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
          document
            .getElementById('scroll-root')
            ?.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
        });
      }
    });
  }


  ngOnDestroy(): void {
    this.inactivityTimerService.resetTimer();
  }

  @HostListener('document:mousemove')
  @HostListener('document:click')
  @HostListener('document:keypress')
  refreshUserActivity(): void {
    this.inactivityTimerService.refreshUserActivity();
  }
}
