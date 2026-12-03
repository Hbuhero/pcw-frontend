import {DOCUMENT} from '@angular/common';
import {DestroyRef, Injectable, computed, effect, inject, signal} from '@angular/core';

export type Theme = 'light' | 'dark';
const STORAGE_KEY = 'pcw-theme';

/**
 * Light/dark theme. Until the person picks one, the app follows the OS setting (and keeps
 * following it if that changes); once they toggle, their choice is saved on this device.
 * The first paint is handled by the inline script in index.html, which uses the same key.
 */
@Injectable({providedIn: 'root'})
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly media = this.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)') ?? null;
  private readonly systemDark = signal(this.media?.matches ?? false);
  private readonly saved = signal<Theme | null>(this.read());

  readonly theme = computed<Theme>(() => this.saved() ?? (this.systemDark() ? 'dark' : 'light'));
  readonly isDark = computed(() => this.theme() === 'dark');

  constructor() {
    const onChange = (event: MediaQueryListEvent) => this.systemDark.set(event.matches);
    this.media?.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => this.media?.removeEventListener('change', onChange));

    effect(() => {
      const theme = this.theme();
      const root = this.document.documentElement;
      root.setAttribute('data-theme', theme);
      this.document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#11110F' : '#F3F3F2');
    });
  }

  toggle(): void { this.set(this.isDark() ? 'light' : 'dark'); }

  set(theme: Theme): void {
    this.saved.set(theme);
    try { localStorage.setItem(STORAGE_KEY, theme); } catch { /* private mode: still applies for this visit */ }
  }

  private read(): Theme | null {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch { return null; }
  }
}
