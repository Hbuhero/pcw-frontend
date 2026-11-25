import {ChangeDetectionStrategy, Component, computed, input, output} from '@angular/core';
import {IconComponent} from '../core/icon.component';
import {ButtonComponent} from '../actions/actions.components';
import {onTone, Tone, toneColor, toneSurface} from '../tone';

/** Role-specific headline above the overview: tinted panel, icon tile, solid tone action pill. */
@Component({
  selector: 'ea-attention-banner',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.--tone]': 'c()',
    '[style.--on]': 'on()',
    '[style.--soft-surface]':'surface()',
    '[class.strong]': 'strong()',
    '[class.clickable]': 'clickable()',
    '[attr.role]': 'clickable() ? "button" : null',
    '[attr.tabindex]': 'clickable() ? 0 : null',
    '(click)': 'clickable() && activate.emit()',
    '(keydown.enter)': 'clickable() && activate.emit()',
    '(keydown.space)': 'activateFromKeyboard($event)',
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
      background:var(--soft-surface);
      border:1px solid var(--color-border);
    }
    :host(.strong) { background:var(--soft-surface); }
    :host(.clickable) { cursor: pointer; }
    .ico {
      width: 42px; height: 42px; border-radius: var(--r-nav); flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      background:var(--soft-surface);
    }
    :host(.strong) .ico { background:var(--soft-surface); }
    .body { flex: 1; min-width: 0; }
    .kicker { font-size:12px; font-weight:500; color: var(--tone); }
    .title { font-size: 16px; font-weight: 700; margin-top: 4px; letter-spacing: -.2px; }
    .text { font-size:14px; font-weight:400; color: var(--text-2); margin-top: 3px; }
    .action {
      display: flex; align-items: center; gap: 7px; padding: 11px 18px; border-radius: var(--r-pill); flex-shrink: 0;
      background: var(--tone); color: var(--on); font-size: 12.5px; font-weight: 700;
    }
  `],
})
export class AttentionBannerComponent {
  activateFromKeyboard(event:Event):void { if(this.clickable()) { event.preventDefault(); this.activate.emit(); } }
  readonly tone = input<Tone | string>('rose');
  readonly kicker = input<string | null>(null);
  readonly title = input('');
  readonly body = input<string | null>(null);
  readonly action = input<string | null>(null);
  readonly icon = input('alert');
  readonly clickable = input(false);
  readonly activate = output<void>();
  protected readonly c = computed(() => toneColor(this.tone()));
  protected readonly surface=computed(()=>toneSurface(this.tone()));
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
    .body { font-size:14px; font-weight:400; color: var(--text-3); max-width: 380px; line-height: 1.5; }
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
      background:var(--color-accent-soft);
      border:1px solid var(--color-border);
    }
    .kicker { font-size:12px; font-weight:500; color: var(--text-4); margin-top: 18px; }
    .title { font-size: 18px; font-weight: 700; letter-spacing: -.3px; margin-top: 6px; }
    .body { font-size:14px; font-weight:400; color: var(--text-3); margin-top: 6px; max-width: 420px; line-height: 1.5; }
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
