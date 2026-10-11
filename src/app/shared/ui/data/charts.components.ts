import {ChangeDetectionStrategy, Component, computed, input, output} from '@angular/core';
import {IconComponent} from '../core/icon.component';
import {SparklineComponent} from '../core/core.components';
import {band, nf, Tone, toneColor} from '../tone';

const GLASS = `
  background: var(--glass); border: 1px solid var(--glass-border);
  backdrop-filter: blur(var(--blur-card)); -webkit-backdrop-filter: blur(var(--blur-card));
  box-shadow: var(--shadow-inset-hi);
`;

/** Overview KPI: tone dot + kicker, 29px value, sparkline, sub-line. */
@Component({
  selector: 'ea-kpi-tile',
  standalone: true,
  imports: [IconComponent, SparklineComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[class.clickable]': 'clickable()', '(click)': 'clickable() && activate.emit()', '[style.--tone]': 'c()'},
  template: `
    <div class="head">
      <div class="dot"></div>
      <div class="label">{{ label() }}</div>
      @if (clickable()) { <ea-icon name="chevronRight" [size]="13" color="var(--text-4)" [stroke]="2.4"/> }
    </div>
    <div class="row">
      <div class="value" [style.color]="valueTone() ? tc(valueTone()) : null">{{ value() }}</div>
      @if (spark() !== false) {
        <ea-sparkline [seed]="seed()" [up]="up()" [d]="sparkD()" [color]="c()"/>
      }
    </div>
    @if (sub()) { <div class="sub">{{ sub() }}</div> }
  `,
  styles: [`
    :host { display: block; ${GLASS} padding: 17px 19px 15px; border-radius: var(--r-tile); min-width: 0; }
    :host(.clickable) { cursor: pointer; }
    :host(.clickable:hover) { background: var(--glass-hi); }
    .head { display: flex; align-items: center; gap: 7px; }
    .dot { width: 7px; height: 7px; border-radius: var(--r-pill); background: var(--tone); }
    .label { flex: 1; font-size: 10px; font-weight: 700; letter-spacing: 1px; color: var(--text-4); }
    .row { display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; margin-top: 10px; }
    .value { font-size: 29px; font-weight: 800; color: var(--text-1); letter-spacing: -1.1px; line-height: 1; }
    .sub { font-size: 11.5px; font-weight: 500; color: var(--text-3); margin-top: 8px; }
  `],
})
export class KpiTileComponent {
  readonly label = input('');
  readonly value = input<string | number>('');
  readonly sub = input<string | null>(null);
  readonly tone = input<Tone | string>('accent');
  readonly valueTone = input<Tone | string | null>(null);
  readonly seed = input(1);
  readonly up = input(true);
  /** false hides the sparkline; a string is used as path data. */
  readonly spark = input<boolean | string>(true);
  readonly clickable = input(true);
  readonly activate = output<void>();
  protected readonly c = computed(() => toneColor(this.tone()));
  protected readonly sparkD = computed(() => (typeof this.spark() === 'string' ? (this.spark() as string) : null));
  protected readonly tc = toneColor;
}

/** Small stat box. compact = drawer stat (glass), panel = page panel (glass-2). */
@Component({
  selector: 'ea-counter-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[class.panel]': `variant() === 'panel'`, '[class.clickable]': 'clickable()', '(click)': 'clickable() && activate.emit()'},
  template: `
    <div class="label">{{ label() }}</div>
    <div class="value" [style.color]="tone() ? tc(tone()) : null">{{ value() }}</div>
    @if (sub()) { <div class="sub">{{ sub() }}</div> }
  `,
  styles: [`
    :host {
      flex: 1; min-width: 0; display: block; padding: 13px 15px; border-radius: var(--r-stat);
      background: var(--glass); border: 1px solid var(--glass-border);
    }
    :host(.panel) { padding: 15px 17px; border-radius: var(--r-panel); background: var(--glass-2); }
    :host(.clickable) { cursor: pointer; }
    :host(.clickable:hover) { background: var(--glass-hi); }
    .label { font-size: 9px; font-weight: 700; letter-spacing: .9px; color: var(--text-4); }
    :host(.panel) .label { font-size: 9.5px; }
    .value { font-size: 19px; font-weight: 800; color: var(--text-1); margin-top: 5px; letter-spacing: -.6px; }
    :host(.panel) .value { font-size: 22px; margin-top: 6px; letter-spacing: -.7px; }
    .sub { font-size: 11px; font-weight: 500; color: var(--text-3); margin-top: 3px; }
  `],
})
export class CounterCardComponent {
  readonly label = input('');
  readonly value = input<string | number>('');
  readonly sub = input<string | null>(null);
  readonly tone = input<Tone | string | null>(null);
  readonly variant = input<'compact' | 'panel'>('compact');
  readonly clickable = input(false);
  readonly activate = output<void>();
  protected readonly tc = toneColor;
}

export interface GaugeDelta {
  value: string;
  note?: string;
  dir?: 'up' | 'down';
  tone?: Tone | string;
}

/** Half-ring compliance gauge: 15px stroke, round caps, banded colour, dashed delta footer. */
@Component({
  selector: 'ea-gauge',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[class.clickable]': 'clickable()', '(click)': 'clickable() && activate.emit()'},
  template: `
    <div class="head">
      <div class="label">{{ label() }}</div>
      @if (clickable()) { <ea-icon name="chevronRight" [size]="13" color="var(--accent)" [stroke]="2.4"/> }
    </div>
    <div class="dial">
      <svg width="224" height="130" viewBox="0 0 224 130">
        <path d="M18 120 A94 94 0 0 1 206 120" fill="none" stroke="var(--track)" stroke-width="15" stroke-linecap="round"/>
        <path [attr.d]="arc()" fill="none" [attr.stroke]="c()" stroke-width="15" stroke-linecap="round"/>
      </svg>
      <div class="centre">
        <div class="value">{{ value() }}%</div>
        @if (caption()) { <div class="caption">{{ caption() }}</div> }
      </div>
    </div>
    @if (delta(); as dl) {
      <div class="delta" [style.--dc]="dc()">
        <ea-icon [name]="dl.dir === 'down' ? 'down' : 'up'" [size]="14" [color]="dc()" [stroke]="2.4"/>
        <span class="dv">{{ dl.value }}</span>
        <span class="dn">{{ dl.note }}</span>
      </div>
    }
  `,
  styles: [`
    :host { ${GLASS} padding: 20px; border-radius: var(--r-card); display: flex; flex-direction: column; min-width: 0; }
    :host(.clickable) { cursor: pointer; }
    .head { display: flex; align-items: center; justify-content: space-between; }
    .label { font-size: 10px; font-weight: 700; letter-spacing: 1.1px; color: var(--text-3); }
    .dial { position: relative; margin: 6px auto 0; width: 224px; height: 130px; }
    svg { display: block; }
    .centre { position: absolute; left: 0; right: 0; bottom: 2px; text-align: center; }
    .value { font-size: 44px; font-weight: 800; letter-spacing: -2px; line-height: .95; }
    .caption { font-size: 11.5px; font-weight: 600; color: var(--text-3); margin-top: 3px; }
    .delta { margin-top: auto; padding-top: 13px; border-top: 1px dashed var(--rule-dash); display: flex; align-items: center; gap: 7px; }
    .dv { font-size: 12px; font-weight: 700; color: var(--dc); }
    .dn { font-size: 12px; font-weight: 500; color: var(--text-3); }
  `],
})
export class GaugeComponent {
  readonly label = input('');
  readonly value = input(0);
  readonly color = input<string | null>(null);
  readonly caption = input<string | null>(null);
  readonly delta = input<GaugeDelta | null>(null);
  readonly floor = input(85);
  readonly clickable = input(true);
  readonly activate = output<void>();
  protected readonly c = computed(() => this.color() || band(this.value(), this.floor()));
  protected readonly dc = computed(() => {
    const d = this.delta();
    return d ? toneColor(d.tone || (d.dir === 'down' ? 'rose' : 'green')) : '';
  });
  /** Always the small arc: correct for a semicircle (fix vs. the source design). */
  protected readonly arc = computed(() => {
    const t = (this.value() / 100) * Math.PI;
    return `M18 120 A94 94 0 0 1 ${(112 - 94 * Math.cos(t)).toFixed(1)} ${(120 - 94 * Math.sin(t)).toFixed(1)}`;
  });
}

export interface DonutSegment {
  label: string;
  value: number;
  tone: Tone | string;
  kind?: string;
}

/** Breakdown donut: 17px stroke with 2px gaps, total in the centre, clickable legend. */
@Component({
  selector: 'ea-split-donut',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="label">{{ label() }}</div>
    <div class="donut">
      <svg width="150" height="150" viewBox="0 0 150 150">
        <circle cx="75" cy="75" r="54" fill="none" stroke="var(--track)" stroke-width="17"/>
        @for (a of arcs(); track $index) {
          <circle cx="75" cy="75" r="54" fill="none" [attr.stroke]="tc(a.s.tone)" stroke-width="17"
                  [attr.stroke-dasharray]="a.dash" [attr.stroke-dashoffset]="a.offset" class="seg"
                  (click)="segment.emit(a.s)"/>
        }
      </svg>
      <div class="centre">
        <div class="total">{{ total() ?? nf(sum()) }}</div>
        <div class="unit">{{ unit() }}</div>
      </div>
    </div>
    <div class="legend">
      @for (s of segments(); track $index) {
        <div class="row" (click)="segment.emit(s)">
          <div class="sw" [style.background]="tc(s.tone)"></div>
          <div class="name">{{ s.label }}</div>
          <div class="num" [style.color]="tc(s.tone)">{{ nf(s.value) }}</div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host { ${GLASS} padding: 20px; border-radius: var(--r-card); display: flex; flex-direction: column; min-width: 0; }
    .label { font-size: 10px; font-weight: 700; letter-spacing: 1.1px; color: var(--text-3); }
    .donut { position: relative; width: 150px; height: 150px; margin: 14px auto 0; }
    svg { display: block; transform: rotate(-90deg); }
    .seg { cursor: pointer; }
    .centre { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; pointer-events: none; }
    .total { font-size: 25px; font-weight: 800; letter-spacing: -.9px; }
    .unit { font-size: 10px; font-weight: 700; letter-spacing: .6px; color: var(--text-4); }
    .legend { margin-top: 14px; display: flex; flex-direction: column; gap: 1px; }
    .row { display: flex; align-items: center; gap: 9px; padding: 7px 9px; border-radius: var(--r-subnav); cursor: pointer; }
    .row:hover { background: var(--glass-hi); }
    .sw { width: 9px; height: 9px; border-radius: var(--r-swatch); flex-shrink: 0; }
    .name { flex: 1; font-size: 12px; font-weight: 600; color: var(--text-2); }
    .num { font-size: 12.5px; font-weight: 800; }
  `],
})
export class SplitDonutComponent {
  readonly label = input('');
  readonly segments = input<DonutSegment[]>([]);
  readonly total = input<string | null>(null);
  readonly unit = input('STAFF');
  readonly segment = output<DonutSegment>();
  protected readonly nf = nf;
  protected readonly tc = toneColor;
  protected readonly sum = computed(() => this.segments().reduce((a, s) => a + s.value, 0));
  protected readonly arcs = computed(() => {
    const tot = this.sum() || 1;
    const C = 2 * Math.PI * 54;
    let off = 0;
    return this.segments().map(s => {
      const len = C * (s.value / tot);
      const a = {s, dash: `${(len - 2).toFixed(1)} ${(C - len + 2).toFixed(1)}`, offset: (-off).toFixed(1)};
      off += len;
      return a;
    });
  });
}

function curvePts(arr: number[], scale: number): [number, number][] {
  let acc = 0;
  return arr.map((x, i) => {
    acc += x;
    return [i * (620 / (arr.length - 1)), 150 - (acc / 100) * 132 * scale];
  });
}

function curvePath(ps: [number, number][]): string {
  return 'M' + ps.map(q => q[0].toFixed(0) + ' ' + q[1].toFixed(1)).join(' L ');
}

/** Cumulative arrival curve: accent line with 20% fill, dashed average, dashed amber shift marker. */
@Component({
  selector: 'ea-arrival-curve',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head">
      <div>
        <div class="label">{{ label() }}</div>
        @if (headline()) { <div class="headline">{{ headline() }}</div> }
      </div>
      <div class="legend">
        <div class="lg"><div class="solid"></div><span>{{ legend()[0] }}</span></div>
        <div class="lg"><div class="dash"></div><span>{{ legend()[1] }}</span></div>
      </div>
    </div>
    <div class="plot">
      <svg viewBox="0 0 620 160" preserveAspectRatio="none">
        <g stroke="var(--rule)" stroke-width="1"><path d="M0 40 H620"/><path d="M0 80 H620"/><path d="M0 120 H620"/></g>
        <path [attr.d]="avg()" fill="none" stroke="var(--text-3)" stroke-width="2" stroke-dasharray="5 5" stroke-linejoin="round"/>
        <path [attr.d]="today() + ' L 620 150 L 0 150 Z'" stroke="none" class="area"/>
        <path [attr.d]="today()" fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
        @if (markerX() != null) {
          <path [attr.d]="'M' + markerX() + ' 0 V150'" stroke="var(--amber)" stroke-width="1.5" stroke-dasharray="4 4" opacity=".7"/>
        }
      </svg>
      <div class="bands">
        @for (l of labels(); track $index) { <div (click)="band.emit({index: $index, label: l, share: todayShares()[$index]})"></div> }
      </div>
    </div>
    <div class="ticks">
      @for (l of labels(); track $index) {
        <div [class.hl]="$index === highlight()" (click)="band.emit({index: $index, label: l, share: todayShares()[$index]})">{{ l }}</div>
      }
    </div>
  `,
  styles: [`
    :host { ${GLASS} padding: 20px 22px; border-radius: var(--r-card); display: flex; flex-direction: column; min-width: 0; }
    .head { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; }
    .label { font-size: 10px; font-weight: 700; letter-spacing: 1.1px; color: var(--text-3); }
    .headline { font-size: 18px; font-weight: 700; margin-top: 5px; letter-spacing: -.3px; }
    .legend { display: flex; gap: 12px; flex-shrink: 0; }
    .lg { display: flex; align-items: center; gap: 6px; }
    .lg span { font-size: 10.5px; font-weight: 600; color: var(--text-3); white-space: nowrap; }
    .solid { width: 14px; height: 3px; border-radius: 2px; background: var(--accent); }
    .dash { width: 14px; height: 0; border-top: 2px dashed var(--text-3); }
    .plot { flex: 1; margin-top: 14px; position: relative; min-height: 168px; }
    svg { width: 100%; height: 168px; display: block; }
    .area { fill: color-mix(in oklab, var(--accent) 20%, transparent); }
    .bands { position: absolute; inset: 0; display: flex; }
    .bands > div { flex: 1; cursor: pointer; }
    .bands > div:hover { background: color-mix(in oklab, var(--accent) 6%, transparent); }
    .ticks { display: flex; margin-top: 8px; }
    .ticks > div { flex: 1; text-align: center; font-size: 10px; font-weight: 700; color: var(--text-4); cursor: pointer; }
    .ticks > div.hl { color: var(--amber); }
  `],
})
export class ArrivalCurveComponent {
  readonly label = input('ARRIVAL CURVE, TODAY');
  readonly headline = input<string | null>(null);
  readonly todayShares = input<number[]>([3, 11, 26, 34, 15, 6, 3, 2], {alias: 'today'});
  readonly average = input<number[]>([4, 9, 21, 30, 19, 9, 5, 3]);
  readonly labels = input<string[]>(['06:00', '06:30', '07:00', '07:30', '08:00', '08:30', '09:00', '09:30']);
  readonly highlight = input(3);
  readonly markerX = input<number | null>(354);
  readonly legend = input<[string, string]>(['Today', '4-week average']);
  readonly band = output<{index: number; label: string; share: number}>();
  protected readonly today = computed(() => curvePath(curvePts(this.todayShares(), 1)));
  protected readonly avg = computed(() => curvePath(curvePts(this.average(), 0.97)));
}
