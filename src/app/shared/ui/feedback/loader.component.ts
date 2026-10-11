import {ChangeDetectionStrategy, Component, input} from '@angular/core';

/** 3px accent bar sliding across a --track rail, with a muted label. */
@Component({
  selector: 'ea-loader',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[class.inline]': 'inline()', role: 'progressbar', '[attr.aria-label]': 'label() || "Loading"'},
  template: `
    <div class="rail"><div class="bar"></div></div>
    @if (label()) { <div class="label">{{ label() }}</div> }
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 8px; width: 100%; }
    :host(.inline) { flex: 1; }
    .rail { position: relative; height: 3px; border-radius: var(--r-pill); background: var(--track); overflow: hidden; }
    .bar {
      position: absolute; top: 0; bottom: 0; width: 40%; border-radius: var(--r-pill); background: var(--accent);
      animation: eaLoader 1.1s var(--ease-out) infinite;
    }
    .label { font-size: 11.5px; font-weight: 600; color: var(--text-3); }
  `],
})
export class LoaderComponent {
  readonly label = input<string | null>('Loading records…');
  readonly inline = input(false);
}

/** Floating drawer-glass pill with a spinning ring. */
@Component({
  selector: 'ea-spinner',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {role: 'status'},
  template: `<div class="spin-ring"></div><div class="label">{{ label() }}</div>`,
  styles: [`
    :host {
      display: inline-flex; align-items: center; gap: 10px; padding: 9px 16px 9px 12px;
      border-radius: var(--r-pill); background: var(--drawer); border: 1px solid var(--glass-border);
      backdrop-filter: blur(var(--blur-menu)); -webkit-backdrop-filter: blur(var(--blur-menu));
      box-shadow: var(--shadow-pop);
    }
    .spin-ring {
      width: 16px; height: 16px; border-radius: var(--r-pill); border: 2px solid var(--track);
      border-top-color: var(--accent); animation: eaSpin .8s linear infinite;
    }
    .label { font-size: 12px; font-weight: 700; color: var(--text-2); }
  `],
})
export class SpinnerComponent {
  readonly label = input('Loading…');
}
