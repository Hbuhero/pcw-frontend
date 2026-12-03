import {Injectable, inject} from '@angular/core';
import {ThemeService} from './theme.service';

export type EaTheme = 'dark' | 'light';

/**
 * Compatibility facade for starter-era callers. ThemeService owns the theme; this only forwards,
 * so there is one source of truth. Injected at boot by AppComponent, which also starts
 * ThemeService on every page (the login page included).
 */
@Injectable({providedIn: 'root'})
export class DarkModeService {
  private readonly themes = inject(ThemeService);
  readonly theme = this.themes.theme;
  get isDarkMode(): boolean { return this.themes.isDark(); }
  toggleDarkMode(): void { this.themes.toggle(); }
  setTheme(theme: EaTheme): void { this.themes.set(theme); }
}
