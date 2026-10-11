import {ChangeDetectionStrategy, Component, computed, input, output} from '@angular/core';
import {IconComponent} from '../core/icon.component';
import {ButtonComponent} from '../actions/actions.components';
import {onTone, Tone, toneColor} from '../tone';

/** Role-specific headline above the overview: tinted panel, icon tile, solid tone action pill. */
@Component({
  selector: 'ea-attention-banner',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.--tone]': 'c()',
    '[style.--on]': 'on()',
    '[class.strong]': 'strong()',
    '[class.clickable]': 'clickable()',
    '(click)': 'clickable() && activate.emit()',
  },
  template: `
    <div class="ico"><ea-icon [name]="icon()" [size]="20" [color]="c()" [stroke]="2.2"/></div>
    <div class="body">
      @if (kicker()) { <div class="kicker">{{ kicker() }}</div> }
      <div class="title">{{ title() }}</div>
      @if (body()) { <div class="text">{{ body() }}</div> }
    </div>
    @if (action()) {
      <div class="action">
        <span>{{ action() }}</span>
        <ea-icon name="chevronRight" [size]="14" [color]="on()" [stroke]="2.6"/>
      </div>
    }
  `,
  styles: [`
    :host {
      display: flex; align-items: center; gap: 18px; padding: 18px 22px; border-radius: var(--r-card);
      background: color-mix(in oklab, var(--tone) 10%, transparent);
      border: 1.5px solid color-mix(in oklab, var(--tone) 34%, transparent);
    }
    :host(.strong) { background: color-mix(in oklab, var(--tone) 11%, transparent); }
    :host(.clickable) { cursor: pointer; }
    .ico {
      width: 42px; height: 42px; border-radius: var(--r-nav); flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      background: color-mix(in oklab, var(--tone) 18%, transparent);
    }
    :host(.strong) .ico { background: color-mix(in oklab, var(--tone) 20%, transparent); }
    .body { flex: 1; min-width: 0; }
    .kicker { font-size: 9.5px; font-weight: 700; letter-spacing: 1.1px; color: var(--tone); }
    .title { font-size: 16px; font-weight: 700; margin-top: 4px; letter-spacing: -.2px; }
    .text { font-size: 12.5px; font-weight: 500; color: var(--text-2); margin-top: 3px; }
    .action {
      display: flex; align-items: center; gap: 7px; padding: 11px 18px; border-radius: var(--r-pill); flex-shrink: 0;
      background: var(--tone); color: var(--on); font-size: 12.5px; font-weight: 700;
    }
  `],
})
export class AttentionBannerComponent {
  readonly tone = input<Tone | string>('rose');
  readonly kicker = input<string | null>(null);
  readonly title = input('');
  readonly body = input<string | null>(null);
  readonly action = input<string | null>(null);
  readonly icon = input('alert');
  readonly clickable = input(true);
  readonly activate = output<void>();
  protected readonly c = computed(() => toneColor(this.tone()));
  protected readonly on = computed(() => onTone(this.tone()));
  protected readonly strong = computed(() => this.tone() === 'amber' || this.tone() === 'violet');
}

/** Inline empty state inside a card or table: says what to do next. */
@Component({
  selector: 'ea-empty-data',
  standalone: true,
  imports: [ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="title">{{ title() }}</div>
    @if (body()) { <div class="body">{{ body() }}</div> }
    @if (actionLabel()) {
      <ea-button size="md" variant="ghost" icon="plus" class="cta" (pressed)="action.emit()">{{ actionLabel() }}</ea-button>
    }
  `,
  styles: [`
    :host { padding: 60px 20px; display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; }
    .title { font-size: 15px; font-weight: 700; }
    .body { font-size: 12.5px; font-weight: 500; color: var(--text-3); max-width: 380px; line-height: 1.5; }
    .cta { margin-top: 10px; }
  `],
})
export class EmptyDataComponent {
  readonly title = input('Nothing here yet');
  readonly body = input<string | null>(null);
  readonly actionLabel = input<string | null>(null);
  readonly action = output<void>();
}

/** Full-panel empty or blocked state: accent icon tile, kicker, title, guidance. */
@Component({
  selector: 'ea-no-data',
  standalone: true,
  imports: [IconComponent, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ico"><ea-icon [name]="icon()" [size]="22" color="var(--accent)" [stroke]="2"/></div>
    <div class="kicker">{{ kicker() }}</div>
    <div class="title">{{ title() }}</div>
    @if (body()) { <div class="body">{{ body() }}</div> }
    @if (actionLabel()) {
      <ea-button icon="plus" class="cta" (pressed)="action.emit()">{{ actionLabel() }}</ea-button>
    }
  `,
  styles: [`
    :host {
      display: flex; flex-direction: column; align-items: center; text-align: center; padding: 72px 24px;
      border-radius: var(--r-card); background: var(--glass); border: 1px solid var(--glass-border);
      backdrop-filter: blur(var(--blur-card)); -webkit-backdrop-filter: blur(var(--blur-card));
      box-shadow: var(--shadow-inset-hi);
    }
    .ico {
      width: 52px; height: 52px; border-radius: 16px; display: flex; align-items: center; justify-content: center;
      background: color-mix(in oklab, var(--accent) 14%, transparent);
      border: 1px solid color-mix(in oklab, var(--accent) 30%, transparent);
    }
    .kicker { font-size: 10px; font-weight: 700; letter-spacing: 1.1px; color: var(--text-4); margin-top: 18px; }
    .title { font-size: 18px; font-weight: 700; letter-spacing: -.3px; margin-top: 6px; }
    .body { font-size: 12.5px; font-weight: 500; color: var(--text-3); margin-top: 6px; max-width: 420px; line-height: 1.5; }
    .cta { margin-top: 20px; }
  `],
})
export class NoDataComponent {
  readonly icon = input('file');
  readonly kicker = input('NO RECORDS');
  readonly title = input('No records in this scope');
  readonly body = input<string | null>(null);
  readonly actionLabel = input<string | null>(null);
  readonly action = output<void>();
}
