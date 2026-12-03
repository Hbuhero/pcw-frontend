import {A11yModule} from '@angular/cdk/a11y';
import {
  ChangeDetectionStrategy, Component, computed, effect, HostListener, inject, Injectable, input, output, signal,
} from '@angular/core';
import {IconButtonComponent, ButtonComponent} from '../actions/actions.components';
import {AvatarComponent, StatusChipComponent} from '../core/core.components';
import {CounterCardComponent} from '../data/charts.components';
import {IconComponent} from '../core/icon.component';
import {CellChip} from '../data/lists.components';
import {Tone, toneColor, toneSurface} from '../tone';

/** Title block for drawers and dialogs: tone kicker, 19px title, sub-line, round close button. */
@Component({
  selector: 'ea-modal-header',
  standalone: true,
  imports: [IconButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="body">
      @if (kicker()) { <div class="kicker" [style.color]="c()">{{ kicker() }}</div> }
      <div class="title" [class.spaced]="!!kicker()">{{ title() }}</div>
      @if (sub()) { <div class="sub">{{ sub() }}</div> }
    </div>
    @if (closable()) {
      <ea-icon-button icon="close" [size]="44" [iconSize]="20" [stroke]="2.4" label="Close" (pressed)="close.emit()"/>
    }
  `,
  styles: [`
    :host { padding: 22px 24px 18px; border-bottom: 1px solid var(--rule); display: flex; align-items: flex-start; gap: 14px; flex-shrink: 0; }
    .body { flex: 1; min-width: 0; }
    .kicker { font-size:12px; font-weight:500; }
    .title { font-size:20px; line-height:28px; font-weight:600; }
    .title.spaced { margin-top: 5px; }
    @media(max-width:767px) { :host { padding:16px; } }
    .sub { font-size: 12px; font-weight: 500; color: var(--text-3); margin-top: 4px; line-height: 1.45; }
  `],
})
export class ModalHeaderComponent {
  readonly kicker = input<string | null>(null);
  readonly tone = input<Tone | string>('accent');
  readonly title = input('');
  readonly sub = input<string | null>(null);
  readonly closable = input(true);
  readonly close = output<void>();
  protected readonly c = computed(() => toneColor(this.tone()));
}

export interface DrawerItem {
  initials?: string;
  title: string;
  sub?: string;
  value?: string;
  chip?: CellChip | null;
}

export interface DrawerStat {
  label: string;
  value: string | number;
  tone?: Tone | string;
}

/** Row inside a drawer list: optional avatar, title, sub, value, chip. */
@Component({
  selector: 'ea-drawer-row',
  standalone: true,
  imports: [AvatarComponent, StatusChipComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (item().initials) { <ea-avatar [initials]="item().initials!" [fontSize]="11"/> }
    <div class="body">
      <div class="t">{{ item().title }}</div>
      @if (item().sub) { <div class="s">{{ item().sub }}</div> }
    </div>
    @if (item().value) { <div class="v">{{ item().value }}</div> }
    @if (item().chip; as c) { <ea-status-chip size="sm" [tone]="c.tone">{{ c.label }}</ea-status-chip> }
  `,
  styles: [`
    :host { display: flex; align-items: center; gap: 13px; padding: 13px 24px; border-bottom: 1px solid var(--rule); }
    .body { flex: 1; min-width: 0; }
    .t { font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .s { font-size: 11px; font-weight: 500; color: var(--text-3); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .v { font-size: 12.5px; font-weight: 700; color: var(--text-2); flex-shrink: 0; }
  `],
})
export class DrawerRowComponent {
  readonly item = input.required<DrawerItem>();
}

/**
 * 520px right panel over a scrim. Header, optional stat strip, scrolling rows / projected body,
 * projected [footer] (usually ea-save-area). Escape and scrim click close it.
 */
@Component({
  selector: 'ea-drawer',
  standalone: true,
  imports: [A11yModule, ModalHeaderComponent, CounterCardComponent, DrawerRowComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="scrim" [class.contained]="contained()" [class.left]="side() === 'left'" (click)="dismissable() && close.emit()">
        <div class="panel" role="dialog" aria-modal="true" tabindex="-1" [attr.aria-label]="ariaLabel()" cdkTrapFocus [cdkTrapFocusAutoCapture]="true" [style.width.px]="width()" (click)="$event.stopPropagation()">
          <ea-modal-header [kicker]="kicker()" [tone]="tone()" [title]="title()" [sub]="sub()" (close)="close.emit()"/>
          @if (stats()?.length) {
            <div class="stats">
              @for (s of stats(); track $index) { <ea-counter-card [label]="s.label" [value]="s.value" [tone]="s.tone ?? null"/> }
            </div>
          }
          <div class="scroll">
            @for (r of items(); track $index) { <ea-drawer-row [item]="r"/> }
            <ng-content/>
          </div>
          <ng-content select="[footer]"/>
        </div>
      </div>
    }
  `,
  styles: [`
    .scrim {
      position: fixed; inset: 0; z-index: 100; display: flex; justify-content: flex-end;
      background: var(--scrim); animation: fadeIn var(--dur-pop) ease-out;
    }
    .scrim.contained { position: absolute; }
    .panel {
      max-width: 100%; height: 100%; display: flex; flex-direction: column; color: var(--text-1);
      background: var(--drawer); border-left: 1px solid var(--color-border);
      animation: slideIn var(--dur-drawer) var(--ease-out);
    }
    .scrim.left { justify-content: flex-start; }
    .scrim.left .panel { border-left: 0; border-right: 1px solid var(--color-border); animation-name: slideInLeft; }
    @media(max-width:767px) { .panel { width:100vw !important; } }
    .stats { display: flex; gap: 10px; padding: 16px 24px 4px; }
    .scroll { flex: 1; overflow-y: auto; padding: 8px 0 20px; }
  `],
})
export class DrawerComponent {
  readonly open = input(false);
  readonly kicker = input<string | null>(null);
  readonly tone = input<Tone | string>('accent');
  readonly title = input('');
  readonly sub = input<string | null>(null);
  readonly stats = input<DrawerStat[] | null>(null);
  readonly items = input<DrawerItem[]>([]);
  readonly width = input(480);
  /** Navigation opens from the left, where the sidebar lives; detail panels from the right. */
  readonly side = input<'left' | 'right'>('right');
  readonly ariaLabel = computed(() => this.title() || 'Details');
  readonly contained = input(false);
  readonly dismissable = input(true);
  readonly close = output<void>();
  private opener: HTMLElement | null = null;

  constructor() { effect(() => this.restoreFocusAfterClose(this.open())); }

  private restoreFocusAfterClose(isOpen: boolean): void {
    if (typeof document === 'undefined') return;
    if (isOpen) { this.opener = document.activeElement instanceof HTMLElement ? document.activeElement : null; return; }
    const target = this.opener; this.opener = null;
    if (target) queueMicrotask(() => { if (target.isConnected) target.focus(); });
  }

  @HostListener('window:keydown.escape')
  protected esc(): void {
    if (this.open() && this.dismissable()) this.close.emit();
  }
}

/** Centred modal: drawer glass, 22 radius, rising entry. Content is projected. */
@Component({
  selector: 'ea-dialog',
  standalone: true,
  imports: [A11yModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="scrim" (click)="dismissable() && close.emit()">
        <div class="panel" role="dialog" aria-modal="true" tabindex="-1" [attr.aria-label]="ariaLabel()" cdkTrapFocus [cdkTrapFocusAutoCapture]="true" [style.width.px]="width()" (click)="$event.stopPropagation()">
          <ng-content select="ea-modal-header"/>
          <div class="scroll"><ng-content/></div>
          <ng-content select="[footer]"/>
        </div>
      </div>
    }
  `,
  styles: [`
    .scrim {
      position: fixed; inset: 0; z-index: 110; display: flex; align-items: center; justify-content: center; padding: 24px;
      background: var(--scrim); animation: fadeIn var(--dur-pop) ease-out;
    }
    .panel {
      max-width: 100%; max-height: 100%; overflow:hidden; display: flex; flex-direction: column; color: var(--text-1);
      border-radius:var(--radius-dialog); background:var(--color-surface); border: 1px solid var(--color-border);
      box-shadow:var(--shadow-dialog); animation: riseIn var(--dur-pop) var(--ease-out);
    }
    .scroll { min-height:0; overflow:auto; }
    @media(max-width:767px) { .scrim { padding:0; } .panel { width:100vw !important; height:100dvh; border-radius:0; border:0; } }
  `],
})
export class DialogComponent {
  readonly open = input(false);
  readonly width = input(480);
  readonly ariaLabel = input('Dialog');
  readonly dismissable = input(true);
  readonly close = output<void>();
  private opener: HTMLElement | null = null;

  constructor() { effect(() => this.restoreFocusAfterClose(this.open())); }

  private restoreFocusAfterClose(isOpen: boolean): void {
    if (typeof document === 'undefined') return;
    if (isOpen) { this.opener = document.activeElement instanceof HTMLElement ? document.activeElement : null; return; }
    const target = this.opener; this.opener = null;
    if (target) queueMicrotask(() => { if (target.isConnected) target.focus(); });
  }

  @HostListener('window:keydown.escape')
  protected esc(): void {
    if (this.open() && this.dismissable()) this.close.emit();
  }
}

/** Yes/no question: tone icon tile, title, message, confirm (rose = destructive) + cancel. */
@Component({
  selector: 'ea-confirmation-dialog',
  standalone: true,
  imports: [A11yModule, DialogComponent, IconComponent, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ea-dialog [open]="open()" [ariaLabel]="title()" [width]="480" (close)="cancel.emit()">
      <div class="body">
        <div class="ico" [style.--tone]="c()" [style.background]="surface()">
          <ea-icon [name]="icon() || (tone() === 'rose' ? 'alert' : 'check')" [size]="20" [color]="c()" [stroke]="2.2"/>
        </div>
        <div>
          <div class="title">{{ title() }}</div>
          @if (message()) { <div class="msg">{{ message() }}</div> }
        </div>
      </div>
      <div class="foot" footer>
        @if (cancelLabel()) { <button type="button" class="cancel-button" cdkFocusInitial (click)="cancel.emit()">{{ cancelLabel() }}</button> }
        @if (tone() === 'rose' || tone() === 'amber') {
          <ea-button variant="tone" [tone]="tone()" [block]="true" (pressed)="confirm.emit()">{{ confirmLabel() }}</ea-button>
        } @else {
          <ea-button [block]="true" (pressed)="confirm.emit()">{{ confirmLabel() }}</ea-button>
        }

      </div>
    </ea-dialog>
  `,
  styles: [`
    .body { padding: 26px 26px 22px; display: flex; flex-direction: column; align-items: flex-start; gap: 14px; }
    .ico {
      width: 42px; height: 42px; border-radius: var(--r-nav); display: flex; align-items: center; justify-content: center;
      background: color-mix(in oklab, var(--tone) 18%, transparent);
    }
    .title { font-size:20px; line-height:28px; font-weight:600; }
    .msg { font-size:14px; font-weight:400; color: var(--text-2); margin-top: 6px; line-height: 1.5; }
    .foot { padding: 16px 26px; border-top: 1px solid var(--rule); display: flex; gap: 10px; }
    .cancel-button { min-height:44px; padding:10px 16px; border:1px solid var(--color-border-control); border-radius:8px; background:var(--color-surface); color:var(--color-text); font:500 14px var(--font); cursor:pointer; }
  `],
})
export class ConfirmationDialogComponent {
  readonly open = input(false);
  readonly tone = input<Tone>('accent');
  readonly icon = input<string | null>(null);
  readonly title = input('Are you sure?');
  readonly message = input<string | null>(null);
  readonly confirmLabel = input('Confirm');
  readonly cancelLabel = input<string | null>('Cancel');
  readonly confirm = output<void>();
  readonly cancel = output<void>();
  protected readonly c = computed(() => toneColor(this.tone()));
  protected readonly surface=computed(()=>toneSurface(this.tone()));
}

export interface ConfirmRequest {
  title: string;
  message?: string;
  tone?: Tone;
  icon?: string;
  confirmLabel?: string;
  /** null hides the cancel button (acknowledge-only notice). */
  cancelLabel?: string | null;
}

interface PendingConfirm extends ConfirmRequest {
  resolve: (ok: boolean) => void;
}

/**
 * Programmatic confirmations. Replaces SweetAlert2 and the old confirmation dialogs:
 * `if (await confirm.ask({title: 'Delete shift?', tone: 'rose', confirmLabel: 'Delete'})) …`
 * Rendered by <ea-confirm-host/> in the app root.
 */
@Injectable({providedIn: 'root'})
export class ConfirmService {
  readonly current = signal<PendingConfirm | null>(null);

  ask(req: ConfirmRequest): Promise<boolean> {
    this.current()?.resolve(false);
    return new Promise<boolean>(resolve => this.current.set({...req, resolve}));
  }

  /** Acknowledge-only notice with a single button. */
  notify(req: Omit<ConfirmRequest, 'cancelLabel'>): Promise<boolean> {
    return this.ask({confirmLabel: 'Close', ...req, cancelLabel: null});
  }

  settle(ok: boolean): void {
    const c = this.current();
    this.current.set(null);
    c?.resolve(ok);
  }
}

@Component({
  selector: 'ea-confirm-host',
  standalone: true,
  imports: [ConfirmationDialogComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (svc.current(); as c) {
      <ea-confirmation-dialog [open]="true" [tone]="c.tone || 'accent'" [icon]="c.icon || null" [title]="c.title"
                              [message]="c.message || null" [confirmLabel]="c.confirmLabel || 'Confirm'"
                              [cancelLabel]="c.cancelLabel === undefined ? 'Cancel' : c.cancelLabel"
                              (confirm)="svc.settle(true)" (cancel)="svc.settle(false)"/>
    }
  `,
})
export class ConfirmHostComponent {
  protected readonly svc = inject(ConfirmService);
}
