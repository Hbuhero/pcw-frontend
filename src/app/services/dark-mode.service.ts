import {Injectable, signal} from '@angular/core';
export type EaTheme = 'dark' | 'light';
/** Compatibility facade: Portico ships only the approved light theme. */
@Injectable({providedIn: 'root'})
export class DarkModeService {
  readonly theme = signal<EaTheme>('light');
  constructor() { this.setTheme('light'); }
  get isDarkMode(): boolean { return false; }
  toggleDarkMode(): void { this.setTheme('light'); }
  setTheme(_theme: EaTheme): void {
    this.theme.set('light'); document.documentElement.setAttribute('data-theme', 'light');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#F5F6F4');
  }
}
