import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';
import {band, rnd, Tone, toneColor, toneSurface} from '../tone';

/** Uppercase label above a title: 10px 700, +1.1px tracking, --text-4. */
@Component({
  selector: 'ea-kicker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.color]': 'color()',
    '[style.font-size.px]': 'size()',
    '[style.letter-spacing.px]': 'spacing()',
  },
  template: `<ng-content/>`,
  styles: [`:host { display: block; font-weight: 700; text-transform: uppercase; }`],
})
export class KickerComponent {
  readonly color = input('var(--text-4)');
  readonly size = input(10);
  readonly spacing = input(1.1);
}

/** White contract panel; the legacy selector is retained for compatibility. */
@Component({
  selector: 'ea-glass-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.--card-padding.px]': 'padding()',
    '[style.border-radius.px]': 'radius()',
    '[class.flush]': 'flush()',
    '[class.clickable]': 'clickable()',
  },
  template: `<ng-content/>`,
  styles: [`
    :host {
      display: block;
      padding:var(--card-padding);
      background: var(--glass);
      border: 1px solid var(--glass-border);
      min-width: 0;
    }
    :host(.flush) { overflow:hidden; padding:0; }
    @media(max-width:767px) { :host:not(.flush) { padding:min(var(--card-padding),16px); } }
    :host(.clickable) { cursor: pointer; }
  `],
})
export class GlassCardComponent {
  readonly padding = input(24);
  readonly radius = input(16);
  readonly flush = input(false);
  readonly clickable = input(false);
}

/** Round initials. person = navy gradient, accent = tinted role badge, code = glass code chip. */
@Component({
  selector: 'ea-avatar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': `'v-' + variant()`,
    '[class.active]': 'active()',
    '[style.width.px]': 'size()',
    '[style.height.px]': 'size()',
    '[style.font-size.px]': 'fontPx()',
  },
  template: `{{ initials() }}`,
  styles: [`
    :host {
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      border-radius:50%; font-weight: 600;
    }
    :host(.v-person) { background: var(--avatar); border: 1px solid var(--glass-border); color: var(--avatar-fg); }
    :host(.v-accent) {
      background: color-mix(in oklab, var(--accent) 16%, transparent);
      border: 1px solid color-mix(in oklab, var(--accent) 36%, transparent);
      color: var(--accent); font-weight: 800;
    }
    :host(.v-code) { background: var(--glass); border: 1px solid var(--glass-border); color: var(--text-3); font-weight: 800; }
    :host(.v-code.active) { color: var(--accent); }
  `],
})
export class AvatarComponent {
  readonly initials = input('');
  readonly size = input(34);
  readonly variant = input<'person' | 'accent' | 'code'>('person');
  readonly active = input(false);
  readonly fontSize = input<number | null>(null);
  protected readonly fontPx = computed(() =>
    this.fontSize() ?? (this.variant() === 'accent' ? 10 : this.variant() === 'code' ? 9.5 : 11.5));
}

/** Status pill: tone at 14% fill and 32% border. */
@Component({
  selector: 'ea-status-chip',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[style.--tone]': 'c()', '[style.--status-surface]':'surface()', '[class]': `'s-' + size()`},
  template: `<ng-content/>`,
  styles: [`
    :host {
      display: inline-flex; align-items: center; flex-shrink: 0; white-space: nowrap;
      padding:4px 8px; border-radius:4px; font-size:12px; line-height:16px; font-weight:500;
      color: var(--tone);
      background:var(--status-surface);
      border:1px solid var(--color-border);
    }
    :host(.s-sm) { padding: 4px 8px; font-size:12px; }
    :host(.s-lg) { padding: 5px 12px; }
  `],
})
export class StatusChipComponent {
  readonly tone = input<Tone | string>('green');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  protected readonly c = computed(() => toneColor(this.tone()));
  protected readonly surface=computed(()=>toneSurface(this.tone()));
}

/** 7px track with a banded fill and a bold percentage label. */
@Component({
  selector: 'ea-progress-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[style.--tone]': 'c()'},
  template: `
    <div class="track" [style.min-width.px]="minWidth()">
      <div class="fill" [style.width.%]="clamped()"></div>
    </div>
    @if (label() !== false) {
      <div class="label" [style.width.px]="labelWidth()" [style.font-size.px]="labelSize()">{{ label() ?? value() + '%' }}</div>
    }
  `,
  styles: [`
    :host { flex: 1; display: flex; align-items: center; gap: 10px; min-width: 0; }
    .track { flex: 1; height: 7px; border-radius: var(--r-pill); background: var(--track); overflow: hidden; }
    .fill { height: 100%; border-radius: var(--r-pill); background: var(--tone); }
    .label { text-align: right; font-weight: 800; color: var(--tone); }
  `],
})
export class ProgressBarComponent {
  readonly value = input(0);
  readonly color = input<string | null>(null);
  readonly label = input<string | false | null>(null);
  readonly labelWidth = input(46);
  readonly labelSize = input(13);
  readonly minWidth = input(40);
  protected readonly c = computed(() => this.color() || band(this.value()));
  protected readonly clamped = computed(() => Math.max(0, Math.min(100, this.value())));
}

export function sparkPath(seed: number, up: boolean): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < 9; i++) {
    const v = rnd(seed + i * 3);
    const trend = up ? i * 0.9 : (8 - i) * 0.6;
    pts.push([i * 7.5, 17 - trend - v * 7]);
  }
  return 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L ');
}

/** 62x22 trend line, 1.8px stroke at 85% opacity. */
@Component({
  selector: 'ea-sparkline',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg [attr.width]="width()" [attr.height]="height()" viewBox="0 0 62 22">
      <path [attr.d]="path()" fill="none" [attr.stroke]="color()" stroke-width="1.8" stroke-linecap="round"
            stroke-linejoin="round" opacity=".85"/>
    </svg>
  `,
  styles: [`:host { display: block; flex-shrink: 0; line-height: 0; } svg { display: block; }`],
})
export class SparklineComponent {
  readonly seed = input(1);
  readonly up = input(true);
  readonly d = input<string | null>(null);
  readonly color = input('var(--accent)');
  readonly width = input(62);
  readonly height = input(22);
  protected readonly path = computed(() => this.d() || sparkPath(this.seed(), this.up()));
}
