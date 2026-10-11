import {Injectable, signal} from '@angular/core';

export type EaTheme = 'dark' | 'light';

/**
 * Theme switch for the eAttendance kit. Dark is the default; the choice lives on
 * <html data-theme="dark|light"> (every token reads it) and persists in localStorage 'ea-theme'.
 * index.html applies the stored value before first paint.
 */
@Injectable({
  providedIn: 'root'
})
export class DarkModeService {
  private static readonly KEY = 'ea-theme';
  readonly theme = signal<EaTheme>('dark');

  constructor() {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(DarkModeService.KEY);
    } catch {
      stored = null;
    }
    this.apply(stored === 'light' ? 'light' : 'dark');
  }

  get isDarkMode(): boolean {
    return this.theme() === 'dark';
  }

  toggleDarkMode(): void {
    this.apply(this.isDarkMode ? 'light' : 'dark');
  }

  setTheme(t: EaTheme): void {
    this.apply(t);
  }

  private apply(t: EaTheme): void {
    this.theme.set(t);
    document.documentElement.setAttribute('data-theme', t);
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', t === 'dark' ? '#06121f' : '#EEF3F8');
    try {
      localStorage.setItem(DarkModeService.KEY, t);
    } catch {
      // Private mode or blocked storage: the theme still applies for this session.
    }
  }
}
