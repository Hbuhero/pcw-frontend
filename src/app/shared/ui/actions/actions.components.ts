import {ChangeDetectionStrategy, Component, computed, input, output, signal} from '@angular/core';
import {IconComponent} from '../core/icon.component';
import {onTone, Tone, toneColor} from '../tone';
import {LoaderComponent} from '../feedback/loader.component';

const SIZES = {
  lg: {icon: 16},
  md: {icon: 14},
  sm: {icon: 13},
  xs: {icon: 12},
};

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'tone' | 'soft';
export type ButtonSize = keyof typeof SIZES;

/**
 * Pill button. primary = solid accent (glow at lg), secondary = glass, ghost = glass-2,
 * tone = solid status colour, soft = tinted status colour. Hover lifts glass to --glass-hi or
 * brightens solids 7%; press scales to .98.
 */
@Component({
  selector: 'ea-button',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': `'v-' + variant() + ' s-' + size()`,
    '[class.block]': 'block()',
    '[class.glow]': 'glow()',
    '[style.--tone]': 'toneC()',
    '[style.--on]': 'onC()',
  },
  template: `
    <button [type]="type()" [disabled]="disabled()" (click)="pressed.emit($event)">
      @if (icon()) { <ea-icon [name]="icon()!" [size]="iconSize()" [stroke]="2.6"/> }
      <ng-content/>
      @if (iconRight()) { <ea-icon [name]="iconRight()!" [size]="iconSize() - 2" [stroke]="2.6"/> }
    </button>
  `,
  styles: [`
    :host { display: inline-flex; flex-shrink: 0; }
    :host(.block) { display: flex; flex: 1; width: 100%; }
    button {
      display: inline-flex; align-items: center; justify-content: center; width: 100%;
      border-radius: var(--r-pill); border: 1px solid transparent;
      font: 700 13.5px/1.2 var(--font); white-space: nowrap; cursor: pointer;
      transition: filter .15s, background .15s, transform .1s;
    }
    button:active:not(:disabled) { transform: scale(.98); }
    button:disabled { opacity: .45; cursor: not-allowed; }
    button:focus-visible { outline: none; box-shadow: var(--ring-focus); }

    :host(.s-lg) button { padding: 13px 22px; font-size: 13.5px; gap: 8px; }
    :host(.s-md) button { padding: 11px 18px; font-size: 12.5px; gap: 7px; }
    :host(.s-sm) button { padding: 8px 15px; font-size: 12px; gap: 6px; }
    :host(.s-xs) button { padding: 7px 15px; font-size: 12px; gap: 6px; }

    :host(.v-primary) button { background: var(--accent); color: var(--accent-on); }
    :host(.v-primary.glow) button { box-shadow: var(--shadow-accent); }
    :host(.v-tone) button { background: var(--tone); color: var(--on); }
    :host(.v-primary) button:hover:not(:disabled), :host(.v-tone) button:hover:not(:disabled) { filter: brightness(1.07); }

    :host(.v-secondary) button { background: var(--glass); color: var(--text-1); border-color: var(--glass-border); }
    :host(.v-secondary) button:hover:not(:disabled) { background: var(--glass-hi); }
    :host(.v-ghost) button { background: var(--glass-2); color: var(--text-1); border-color: var(--glass-border); }
    :host(.v-ghost) button:hover:not(:disabled) { background: var(--glass); }
    :host(.v-soft) button {
      background: color-mix(in oklab, var(--tone) 14%, transparent); color: var(--tone);
      border-color: color-mix(in oklab, var(--tone) 32%, transparent);
    }
    :host(.v-soft) button:hover:not(:disabled) { background: color-mix(in oklab, var(--tone) 22%, transparent); }
  `],
})
export class ButtonComponent {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('lg');
  readonly tone = input<Tone | string | null>(null);
  readonly icon = input<string | null>(null);
  readonly iconRight = input<string | null>(null);
  readonly block = input(false);
  readonly elevated = input<boolean | null>(null);
  readonly disabled = input(false);
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  /** Click on the inner button (never fires while disabled). */
  readonly pressed = output<MouseEvent>();

  protected readonly iconSize = computed(() => SIZES[this.size()]?.icon ?? 16);
  protected readonly glow = computed(() => this.variant() === 'primary' && this.elevated() !== false && this.size() === 'lg' && !this.block());
  protected readonly toneC = computed(() => toneColor(this.tone() || 'accent'));
  protected readonly onC = computed(() => onTone(this.tone()));
}

/** Round glass button holding one icon. */
@Component({
  selector: 'ea-icon-button',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" [attr.aria-label]="label()" [attr.title]="label()" [disabled]="disabled()"
            [style.width.px]="size()" [style.height.px]="size()" (click)="pressed.emit($event)">
      <ea-icon [name]="icon()" [size]="iconSize() ?? round(size() * .47)" color="var(--text-2)" [stroke]="stroke()"/>
    </button>
  `,
  styles: [`
    :host { display: inline-flex; flex-shrink: 0; }
    button {
      display: flex; align-items: center; justify-content: center; padding: 0; cursor: pointer;
      border-radius: var(--r-pill); background: var(--glass); border: 1px solid var(--glass-border);
      transition: background .15s;
    }
    button:hover:not(:disabled) { background: var(--glass-hi); }
    button:disabled { opacity: .45; cursor: not-allowed; }
    button:focus-visible { outline: none; box-shadow: var(--ring-focus); }
  `],
})
export class IconButtonComponent {
  readonly icon = input.required<string>();
  readonly size = input(34);
  readonly iconSize = input<number | null>(null);
  readonly stroke = input(2);
  readonly label = input('');
  readonly disabled = input(false);
  readonly pressed = output<MouseEvent>();
  protected readonly round = Math.round;
}

/** Small glass pill with a left chevron, placed above a detail page title. */
@Component({
  selector: 'ea-back-button',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" (click)="pressed.emit($event)">
      <ea-icon name="chevronLeft" [size]="12" color="var(--text-3)" [stroke]="2.6"/>
      {{ label() }}
    </button>
  `,
  styles: [`
    :host { display: inline-flex; }
    button {
      display: inline-flex; align-items: center; gap: 6px; padding: 6px 13px 6px 9px; cursor: pointer;
      border-radius: var(--r-pill); background: var(--glass-2); border: 1px solid var(--glass-border);
      font: 700 12.5px var(--font); color: var(--text-2);
    }
    button:hover { background: var(--glass); }
  `],
})
export class BackButtonComponent {
  readonly label = input('Back');
  readonly pressed = output<MouseEvent>();
}

/**
 * Drawer and form footer: full-width primary action + secondary close. confirmFirst swaps the
 * buttons for an inline yes/no question; saving shows the accent loader.
 */
@Component({
  selector: 'ea-save-area',
  standalone: true,
  imports: [ButtonComponent, LoaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[class.bordered]': 'bordered()'},
  template: `
    @if (saving()) {
      <ea-loader [inline]="true" [label]="savingText()"/>
    } @else if (asking()) {
      <div class="question">{{ confirmText() }}</div>
      <ea-button size="md" [type]="type()" (pressed)="asking.set(false); save.emit()">Yes, continue</ea-button>
      <ea-button size="md" variant="secondary" (pressed)="asking.set(false)">No</ea-button>
    } @else {
      <ea-button [block]="true" [icon]="saveIcon()" [disabled]="disabled()" [type]="confirmFirst() ? 'button' : type()"
                 (pressed)="confirmFirst() ? asking.set(true) : save.emit()">{{ saveText() }}</ea-button>
      @if (showCancel()) {
        <ea-button variant="secondary" class="cancel" (pressed)="cancel.emit()">{{ cancelText() }}</ea-button>
      }
    }
  `,
  styles: [`
    :host { flex-shrink: 0; padding: 16px 24px; display: flex; align-items: center; gap: 10px; min-height: 79px; }
    :host(.bordered) { border-top: 1px solid var(--rule); }
    .question { flex: 1; font-size: 12.5px; font-weight: 700; color: var(--text-2); }
    .cancel ::ng-deep button { padding: 13px 20px; }
  `],
})
export class SaveAreaComponent {
  readonly saveText = input('Save change');
  readonly cancelText = input('Close');
  readonly saveIcon = input<string | null>(null);
  readonly confirmFirst = input(false);
  readonly confirmText = input('Write this change to the audit log?');
  readonly saving = input(false);
  readonly savingText = input('Saving…');
  readonly bordered = input(true);
  readonly disabled = input(false);
  readonly showCancel = input(true);
  /** Use 'submit' when the save area sits inside a <form>. */
  readonly type = input<'button' | 'submit'>('button');
  readonly save = output<void>();
  readonly cancel = output<void>();
  protected readonly asking = signal(false);
}

const SYSTEM: Record<string, [Tone, string]> = {
  approve: ['green', 'check'],
  return: ['amber', 'chevronLeft'],
  reject: ['rose', 'close'],
  primary: ['accent', 'send'],
};

/** Workflow decision button: soft tone, small. approve / return / reject / primary. */
@Component({
  selector: 'ea-system-button',
  standalone: true,
  imports: [ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ea-button variant="soft" size="sm" [tone]="m()[0]" [icon]="icon() || m()[1]" [disabled]="disabled()"
               (pressed)="pressed.emit($event)">{{ label() }}</ea-button>
  `,
})
export class SystemButtonComponent {
  readonly theme = input<'approve' | 'return' | 'reject' | 'primary'>('approve');
  readonly label = input('');
  readonly icon = input<string | null>(null);
  readonly disabled = input(false);
  readonly pressed = output<MouseEvent>();
  protected readonly m = computed(() => SYSTEM[this.theme()] || SYSTEM['primary']);
}

export interface SegmentedOption<T = string> {
  value: T;
  label: string;
}

/** Pill switch for in-page view changes; the active segment is solid accent. */
@Component({
  selector: 'ea-segmented',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (o of options(); track o.value) {
      <button type="button" [class.on]="o.value === value()" (click)="valueChange.emit(o.value)">{{ o.label }}</button>
    }
  `,
  styles: [`
    :host {
      display: inline-flex; padding: 4px; flex-shrink: 0;
      border-radius: var(--r-pill); background: var(--glass-2); border: 1px solid var(--glass-border);
    }
    button {
      padding: 6px 13px; border-radius: var(--r-pill); border: 0; background: transparent; cursor: pointer;
      font: 700 11.5px var(--font); color: var(--text-3); white-space: nowrap; transition: background .15s, color .15s;
    }
    button.on { background: var(--accent); color: var(--accent-on); }
  `],
})
export class SegmentedComponent<T = string> {
  readonly options = input<SegmentedOption<T>[]>([]);
  readonly value = input<T | null>(null);
  readonly valueChange = output<T>();
}
