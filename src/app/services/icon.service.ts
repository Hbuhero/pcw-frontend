import {inject, Injectable} from '@angular/core';
import {MatIconRegistry} from '@angular/material/icon';
import {DomSanitizer} from '@angular/platform-browser';
import {LucideIconData} from 'lucide-angular';
import {ALIASES, ICONS, LUCIDE} from '../shared/constants/icons';

/**
 * Registers PCW's glyphs with Material's icon registry, the way NCC's FaIconService registers
 * Font Awesome: after `register()` runs at start-up, `<mat-icon svgIcon="plus"/>` works anywhere,
 * and so do the Material Icons names in ALIASES (`svgIcon="delete"` draws the trash glyph).
 *
 * Literal SVGs, not a font: no network request, no flash of ligature text, and the strokes
 * follow `currentColor`, so icons take their colour from the button or text they sit in.
 */
@Injectable({providedIn: 'root'})
export class IconService {
  private readonly registry = inject(MatIconRegistry);
  private readonly sanitizer = inject(DomSanitizer);
  private registered = false;

  register(): void {
    if (this.registered) return;
    this.registered = true;
    const svgs = new Map<string, string>();
    for (const [name, d] of Object.entries(ICONS)) svgs.set(name, IconService.svg(`<path d="${d}"/>`));
    for (const [name, nodes] of Object.entries(LUCIDE)) svgs.set(name, IconService.svg(IconService.lucideNodes(nodes)));
    for (const [alias, target] of Object.entries(ALIASES)) {
      if (!svgs.has(alias) && svgs.has(target)) svgs.set(alias, svgs.get(target)!);
    }
    // The SVGs are compile-time constants from this repo, never user input, so trusting them is safe.
    for (const [name, svg] of svgs) this.registry.addSvgIconLiteral(name, this.sanitizer.bypassSecurityTrustHtml(svg));
  }

  /** Names that resolve to a glyph; useful for icon pickers and config validation. */
  static names(): string[] {
    return [...new Set([...Object.keys(ICONS), ...Object.keys(LUCIDE), ...Object.keys(ALIASES)])].sort();
  }

  private static svg(body: string): string {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"'
      + ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  }

  private static lucideNodes(nodes: LucideIconData): string {
    return nodes.map(([tag, attrs]) => {
      const a = Object.entries(attrs).filter(([k]) => k !== 'key').map(([k, v]) => `${k}="${v}"`).join(' ');
      return `<${tag} ${a}/>`;
    }).join('');
  }
}
