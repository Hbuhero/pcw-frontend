import {ChangeDetectionStrategy, Component, computed, input, output, signal, TemplateRef} from '@angular/core';
import {NgTemplateOutlet} from '@angular/common';
import {IconComponent} from '../core/icon.component';
import {AvatarComponent, ProgressBarComponent, StatusChipComponent} from '../core/core.components';
import {EmptyDataComponent} from '../feedback/feedback.components';
import {SegmentedComponent} from '../actions/actions.components';
import {band, nf, Tone, toneColor} from '../tone';

const GLASS = `
  background: var(--glass); border: 1px solid var(--glass-border);
  backdrop-filter: blur(var(--blur-card)); -webkit-backdrop-filter: blur(var(--blur-card));
  box-shadow: var(--shadow-inset-hi);
`;

export interface DataColumn {
  key: string;
  label: string;
  flex?: number;
  align?: 'left' | 'right' | 'center';
  muted?: boolean;
  /** text (default), chip, bar, action, or template (uses cellTemplate). */
  type?: 'text' | 'chip' | 'bar' | 'action' | 'template';
}

export interface CellText {
  text: string | number;
  sub?: string;
  strong?: boolean;
  color?: string;
}

export interface CellChip {
  label: string;
  tone: Tone | string;
}

export interface CellAction {
  label: string;
  primary?: boolean;
  onClick?: () => void;
}

export interface DataRow {
  id?: string | number;
  highlight?: boolean;
  [key: string]: unknown;
}

/** Glass table: banded header, 13px rows separated by hairlines, typed cells, empty state. */
@Component({
  selector: 'ea-data-table',
  standalone: true,
  imports: [StatusChipComponent, ProgressBarComponent, EmptyDataComponent, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-content select="[header]"/>
    <div class="head">
      @for (c of columns(); track c.key) {
        <div class="th" [style.flex]="c.flex || 1" [style.text-align]="c.align || 'left'">{{ c.label }}</div>
      }
    </div>
    @for (r of rows(); track r.id ?? $index) {
      <div class="tr" [class.clickable]="clickable()" [class.alert]="r.highlight" (click)="clickable() && rowClick.emit(r)">
        @for (c of columns(); track c.key) {
          <div class="td" [style.flex]="c.flex || 1" [style.justify-content]="just(c)">
            @switch (c.type) {
              @case ('chip') {
                @if (asChip(r[c.key]); as v) { <ea-status-chip [tone]="v.tone">{{ v.label }}</ea-status-chip> }
              }
              @case ('bar') {
                @if (asBar(r[c.key]); as v) {
                  <ea-progress-bar [value]="v.value" [color]="v.color ?? null" [labelWidth]="44" [labelSize]="12.5" [minWidth]="50"/>
                }
              }
              @case ('action') {
                @if (asAction(r[c.key]); as v) {
                  <button type="button" class="act" [class.primary]="v.primary"
                          (click)="act($event, v)">{{ v.label }}</button>
                }
              }
              @case ('template') {
                <ng-container [ngTemplateOutlet]="cellTemplate()" [ngTemplateOutletContext]="{$implicit: r, column: c}"/>
              }
              @default {
                @if (asText(r[c.key]); as v) {
                  <div class="cell">
                    <div class="t" [class.strong]="v.strong" [class.muted]="c.muted" [style.color]="v.color || null">{{ v.text }}</div>
                    @if (v.sub) { <div class="s">{{ v.sub }}</div> }
                  </div>
                }
              }
            }
          </div>
        }
      </div>
    }
    @if (!rows().length && !loading()) {
      <ea-empty-data [title]="emptyTitle()" [body]="emptyBody()"/>
    }
    <ng-content/>
  `,
  styles: [`
    :host { display: block; ${GLASS} border-radius: var(--r-card); overflow: hidden; min-width: 0; }
    .head { display: flex; align-items: center; gap: 14px; padding: 11px 22px; background: var(--glass-2); border-bottom: 1px solid var(--rule); }
    .th { min-width: 0; font-size: 9.5px; font-weight: 700; letter-spacing: 1px; color: var(--text-4); }
    .tr { display: flex; align-items: center; gap: 14px; padding: 13px 22px; border-bottom: 1px solid var(--rule); }
    .tr.clickable { cursor: pointer; }
    .tr.clickable:hover { background: var(--glass-hi); }
    .tr.alert { background: color-mix(in oklab, var(--rose) 6%, transparent); }
    .td { min-width: 0; display: flex; align-items: center; gap: 9px; }
    .cell { min-width: 0; }
    .t { font-size: 13px; font-weight: 600; color: var(--text-1); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .t.muted { color: var(--text-2); }
    .t.strong { font-weight: 700; }
    .s { font-size: 11px; font-weight: 500; color: var(--text-3); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .act {
      padding: 7px 15px; border-radius: var(--r-pill); cursor: pointer; font: 700 12px var(--font);
      background: var(--glass-2); border: 1px solid var(--glass-border); color: var(--text-1);
    }
    .act.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-on); }
  `],
})
export class DataTableComponent {
  readonly columns = input<DataColumn[]>([]);
  readonly rows = input<DataRow[]>([]);
  readonly clickable = input(true);
  readonly loading = input(false);
  readonly emptyTitle = input('Nothing matches');
  readonly emptyBody = input('Clear the search to see all records in this scope.');
  readonly cellTemplate = input<TemplateRef<unknown> | null>(null);
  readonly rowClick = output<DataRow>();

  protected just(c: DataColumn): string {
    return c.align === 'right' ? 'flex-end' : c.align === 'center' ? 'center' : 'flex-start';
  }

  protected asText(v: unknown): CellText | null {
    if (v == null || v === '') return null;
    return typeof v === 'object' ? (v as CellText) : {text: v as string};
  }

  protected asChip(v: unknown): CellChip | null {
    return (v as CellChip) || null;
  }

  protected asBar(v: unknown): {value: number; color?: string} | null {
    return (v as {value: number; color?: string}) || null;
  }

  protected asAction(v: unknown): CellAction | null {
    return (v as CellAction) || null;
  }

  protected act(e: MouseEvent, v: CellAction): void {
    if (!v.onClick) return;
    e.stopPropagation();
    v.onClick();
  }
}

export interface LeagueRow<T = unknown> {
  code?: string;
  name: string;
  meta?: string;
  staff: number;
  absent: number;
  pct: number;
  node?: T;
}

const SORTS = [
  {value: 'worst', label: 'Worst first'},
  {value: 'best', label: 'Best first'},
  {value: 'size', label: 'Largest'},
];

/** Ranked scope table with compliance bars; rows under the floor get a rose wash. */
@Component({
  selector: 'ea-league-table',
  standalone: true,
  imports: [IconComponent, ProgressBarComponent, SegmentedComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="top">
      <div>
        <div class="title">{{ title() }}</div>
        @if (sub()) { <div class="sub">{{ sub() }}</div> }
      </div>
      <ea-segmented [options]="sorts" [value]="sort()" (valueChange)="sort.set($any($event))"/>
    </div>
    <div class="head">
      <div class="rank"></div>
      <div class="h name">{{ colName() }}</div>
      <div class="h staff">STAFF</div>
      <div class="h absent">ABSENT</div>
      <div class="h comp">COMPLIANCE</div>
      <div class="chev"></div>
    </div>
    @for (r of sorted(); track r.code || r.name; let i = $index) {
      <div class="row" [class.alert]="r.pct < floor()" (click)="rowClick.emit(r)">
        <div class="rank">{{ pad(i + 1) }}</div>
        <div class="name">
          <div class="n">{{ r.name }}</div>
          @if (r.meta) { <div class="m">{{ r.meta }}</div> }
        </div>
        <div class="staff">{{ nf(r.staff) }}</div>
        <div class="absent">{{ nf(r.absent) }}</div>
        <div class="comp"><ea-progress-bar [value]="r.pct" [color]="band(r.pct, floor())"/></div>
        <ea-icon name="chevronRight" [size]="14" color="var(--text-4)" [stroke]="2.4"/>
      </div>
    }
  `,
  styles: [`
    :host { display: block; ${GLASS} border-radius: var(--r-card); overflow: hidden; min-width: 0; }
    .top { padding: 18px 22px 13px; display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; }
    .title { font-size: 14.5px; font-weight: 700; }
    .sub { font-size: 11.5px; font-weight: 500; color: var(--text-3); margin-top: 3px; }
    .head {
      display: flex; align-items: center; gap: 12px; padding: 8px 22px; background: var(--glass-2);
      border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule);
    }
    .h { font-size: 9.5px; font-weight: 700; letter-spacing: 1px; color: var(--text-4); }
    .rank { width: 24px; font-size: 11.5px; font-weight: 800; color: var(--text-4); }
    .name { flex: 2.6; min-width: 0; }
    .staff { width: 74px; text-align: right; }
    .absent { width: 70px; text-align: right; }
    .comp { flex: 1.8; display: flex; min-width: 0; text-align: right; }
    .head .comp { display: block; }
    .chev { width: 18px; }
    .row { display: flex; align-items: center; gap: 12px; padding: 12px 22px; border-bottom: 1px solid var(--rule); cursor: pointer; }
    .row:hover { background: var(--glass-hi); }
    .row.alert { background: color-mix(in oklab, var(--rose) 6%, transparent); }
    .n { font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .m { font-size: 11px; font-weight: 500; color: var(--text-3); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .row .staff { font-size: 12.5px; font-weight: 600; color: var(--text-2); }
    .row .absent { font-size: 12.5px; font-weight: 700; color: var(--rose); }
  `],
})
export class LeagueTableComponent<T = unknown> {
  readonly title = input('');
  readonly sub = input<string | null>('Select a row to open that scope. Everything below follows it.');
  readonly colName = input('MINISTRY');
  readonly rows = input<LeagueRow<T>[]>([]);
  readonly floor = input(85);
  readonly rowClick = output<LeagueRow<T>>();
  protected readonly sort = signal('worst');
  protected readonly sorts = SORTS;
  protected readonly nf = nf;
  protected readonly band = band;
  protected readonly sorted = computed(() => {
    const s = this.sort();
    return this.rows().slice().sort((a, b) => (s === 'size' ? b.staff - a.staff : s === 'best' ? b.pct - a.pct : a.pct - b.pct));
  });
  protected pad(n: number): string {
    return String(n).padStart(2, '0');
  }
}

export interface ConfigRow {
  title: string;
  sub?: string;
  value?: string;
  chip?: CellChip | null;
  action?: string;
  [key: string]: unknown;
}

/** Settings list: title + sub, value or chip, and an Edit / View / Generate pill. */
@Component({
  selector: 'ea-config-list',
  standalone: true,
  imports: [IconComponent, StatusChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="top">
      <div>
        <div class="title">{{ title() }}</div>
        @if (sub()) { <div class="sub">{{ sub() }}</div> }
      </div>
      @if (readOnly()) {
        <div class="lock">
          <ea-icon name="lock" [size]="13" color="var(--text-3)" [stroke]="2.2"/>
          <span>{{ readOnlyNote() }}</span>
        </div>
      }
    </div>
    @for (r of rows(); track $index) {
      <div class="row" (click)="rowClick.emit(r)">
        <div class="body">
          <div class="t">{{ r.title }}</div>
          @if (r.sub) { <div class="s">{{ r.sub }}</div> }
        </div>
        @if (r.value) { <div class="v">{{ r.value }}</div> }
        @if (r.chip) { <ea-status-chip size="lg" [tone]="r.chip.tone">{{ r.chip.label }}</ea-status-chip> }
        <div class="act">{{ r.action || (readOnly() ? 'View' : 'Edit') }}</div>
      </div>
    }
  `,
  styles: [`
    :host { display: block; ${GLASS} border-radius: var(--r-card); overflow: hidden; min-width: 0; }
    .top { padding: 18px 22px; display: flex; align-items: center; justify-content: space-between; gap: 18px; border-bottom: 1px solid var(--rule); }
    .title { font-size: 14.5px; font-weight: 700; }
    .sub { font-size: 11.5px; font-weight: 500; color: var(--text-3); margin-top: 3px; }
    .lock { display: flex; align-items: center; gap: 7px; padding: 8px 14px; border-radius: var(--r-pill); background: var(--track); }
    .lock span { font-size: 11.5px; font-weight: 700; color: var(--text-3); }
    .row { display: flex; align-items: center; gap: 16px; padding: 15px 22px; border-bottom: 1px solid var(--rule); cursor: pointer; }
    .row:hover { background: var(--glass-hi); }
    .body { flex: 1; min-width: 0; }
    .t { font-size: 13.5px; font-weight: 700; }
    .s { font-size: 11.5px; font-weight: 500; color: var(--text-3); margin-top: 3px; line-height: 1.5; }
    .v { font-size: 14px; font-weight: 700; text-align: right; flex-shrink: 0; }
    .act {
      padding: 8px 15px; border-radius: var(--r-pill); background: var(--glass-2); border: 1px solid var(--glass-border);
      font-size: 12px; font-weight: 700; flex-shrink: 0;
    }
  `],
})
export class ConfigListComponent {
  readonly title = input('');
  readonly sub = input<string | null>(null);
  readonly readOnly = input(false);
  readonly readOnlyNote = input('View only for your role');
  readonly rows = input<ConfigRow[]>([]);
  readonly rowClick = output<ConfigRow>();
}

export interface PermissionRow {
  key: string;
  short: string;
  name: string;
  scope: string;
  /** 0 none, 1 view, 2 manage per capability. */
  levels: number[];
}

/** Role template x capability grid: Manage (accent), View (track), – (none). */
@Component({
  selector: 'ea-permission-matrix',
  standalone: true,
  imports: [AvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="head">
      <div class="first">{{ firstCol() }}</div>
      @for (c of caps(); track c) { <div class="cap">{{ c }}</div> }
    </div>
    @for (r of rows(); track r.key) {
      <div class="row" [class.on]="r.key === activeKey()" (click)="rowClick.emit(r)">
        <div class="first role">
          <ea-avatar variant="code" [size]="26" [initials]="r.short" [active]="r.key === activeKey()"/>
          <div class="who">
            <div class="n">{{ r.name }}</div>
            <div class="sc">{{ r.scope }}</div>
          </div>
        </div>
        @for (l of r.levels; track $index) {
          <div class="cell"><span class="lv" [class.l1]="l === 1" [class.l2]="l === 2">{{ l === 2 ? 'Manage' : l === 1 ? 'View' : '–' }}</span></div>
        }
      </div>
    }
  `,
  styles: [`
    :host {
      display: block; background: var(--glass); border: 1px solid var(--glass-border);
      backdrop-filter: blur(var(--blur-card)); -webkit-backdrop-filter: blur(var(--blur-card));
      border-radius: var(--r-card); overflow: hidden;
    }
    .head { display: flex; align-items: flex-end; gap: 10px; padding: 12px 22px; background: var(--glass-2); border-bottom: 1px solid var(--rule); }
    .first { flex: 2.4; min-width: 0; }
    .head .first { font-size: 9.5px; font-weight: 700; letter-spacing: 1px; color: var(--text-4); }
    .cap { flex: 1; text-align: center; font-size: 9px; font-weight: 700; letter-spacing: .4px; color: var(--text-4); line-height: 1.3; }
    .row { display: flex; align-items: center; gap: 10px; padding: 13px 22px; border-bottom: 1px solid var(--rule); cursor: pointer; }
    .row.on { background: color-mix(in oklab, var(--accent) 8%, transparent); }
    .role { display: flex; align-items: center; gap: 10px; }
    .who { min-width: 0; }
    .n { font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sc { font-size: 10.5px; font-weight: 600; color: var(--text-4); margin-top: 2px; }
    .cell { flex: 1; display: flex; align-items: center; justify-content: center; }
    .lv { font-size: 10.5px; font-weight: 700; padding: 3px 9px; border-radius: var(--r-pill); color: var(--text-4); }
    .lv.l1 { color: var(--text-2); background: var(--track); }
    .lv.l2 { color: var(--accent-on); background: var(--accent); }
  `],
})
export class PermissionMatrixComponent {
  readonly caps = input<string[]>([]);
  readonly rows = input<PermissionRow[]>([]);
  readonly activeKey = input<string | null>(null);
  readonly firstCol = input('ROLE TEMPLATE');
  readonly rowClick = output<PermissionRow>();
}

export interface FeedItem {
  title: string;
  sub?: string;
  value?: string;
  tone?: Tone | string;
  icon?: string;
  kind?: string;
  [key: string]: unknown;
}

/** Activity / exception feed: tinted icon tile, title, sub-line, tone value. */
@Component({
  selector: 'ea-feed-list',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="top">
      <div class="title">{{ title() }}</div>
      @if (sub()) { <div class="sub">{{ sub() }}</div> }
    </div>
    @for (f of items(); track $index) {
      <div class="row" [style.--tone]="color(f)" [class.neutral]="isNeutral(f)" (click)="itemClick.emit(f)">
        <div class="ico"><ea-icon [name]="f.icon || 'alert'" [size]="15" [color]="color(f)" [stroke]="2.2"/></div>
        <div class="body">
          <div class="t">{{ f.title }}</div>
          @if (f.sub) { <div class="s">{{ f.sub }}</div> }
        </div>
        @if (f.value) { <div class="v">{{ f.value }}</div> }
      </div>
    }
    @if (!items().length) { <div class="empty">{{ emptyText() }}</div> }
  `,
  styles: [`
    :host { display: block; ${GLASS} border-radius: var(--r-card); overflow: hidden; min-width: 0; }
    .top { padding: 18px 20px 14px; }
    .title { font-size: 14.5px; font-weight: 700; }
    .sub { font-size: 11.5px; font-weight: 500; color: var(--text-3); margin-top: 3px; }
    .row { display: flex; align-items: flex-start; gap: 12px; padding: 13px 20px; border-top: 1px solid var(--rule); cursor: pointer; }
    .row:hover { background: var(--glass-hi); }
    .ico {
      width: 30px; height: 30px; border-radius: var(--r-icon); flex-shrink: 0; display: flex; align-items: center; justify-content: center;
      background: color-mix(in oklab, var(--tone) 16%, transparent);
    }
    .row.neutral .ico { background: var(--track); }
    .body { flex: 1; min-width: 0; }
    .t { font-size: 12.5px; font-weight: 700; line-height: 1.35; }
    .s { font-size: 11px; font-weight: 500; color: var(--text-3); margin-top: 3px; line-height: 1.4; }
    .v { font-size: 11px; font-weight: 700; color: var(--tone); flex-shrink: 0; }
    .empty { padding: 22px 20px; border-top: 1px solid var(--rule); font-size: 12.5px; font-weight: 500; color: var(--text-3); }
  `],
})
export class FeedListComponent {
  readonly title = input('');
  readonly sub = input<string | null>(null);
  readonly items = input<FeedItem[]>([]);
  readonly emptyText = input('Nothing waiting on you.');
  readonly itemClick = output<FeedItem>();

  protected isNeutral(f: FeedItem): boolean {
    return !f.tone || f.tone === 'neutral';
  }

  protected color(f: FeedItem): string {
    return this.isNeutral(f) ? 'var(--text-2)' : toneColor(f.tone);
  }
}
