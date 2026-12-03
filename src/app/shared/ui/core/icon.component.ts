import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';
import {LucideAngularModule} from 'lucide-angular';
import {ALIASES, ICONS, LUCIDE} from '../../constants/icons';
export {ALIASES, ICONS, LUCIDE} from '../../constants/icons';

export type IconName = keyof typeof ICONS | keyof typeof LUCIDE | string;

/** Stroke icon on a 24px grid, round caps and joins. The only icon component in the app. */
@Component({
  selector: 'ea-icon',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {class: 'ea-icon', 'aria-hidden': 'true'},
  template: `
    @if (path(); as p) {
      <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 24 24" fill="none" [attr.stroke]="color()"
           [attr.stroke-width]="stroke()" stroke-linecap="round" stroke-linejoin="round">
        <path [attr.d]="p"/>
      </svg>
    } @else if (lucide(); as l) {
      <lucide-icon [img]="l" [size]="size()" [color]="color()" [strokeWidth]="stroke()"/>
    }
  `,
  styles: [`
    :host { display: inline-flex; flex-shrink: 0; line-height: 0; }
    svg { display: block; }
  `],
})
export class IconComponent {
  readonly name = input<IconName>('');
  /** Raw path data; wins over name. */
  readonly d = input<string | null>(null);
  readonly size = input<number>(16);
  readonly color = input<string>('currentColor');
  readonly stroke = input<number>(2);

  private readonly resolved = computed(() => {
    const n = (this.name() || '').trim();
    return ICONS[n] || LUCIDE[n] ? n : ALIASES[n] || n;
  });
  protected readonly path = computed(() => this.d() || ICONS[this.resolved()] || null);
  protected readonly lucide = computed(() => LUCIDE[this.resolved()] || null);
}
