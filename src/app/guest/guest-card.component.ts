import {ChangeDetectionStrategy, Component, input} from '@angular/core';

/**
 * The signed-out frame: a centred card on the page gradient with the brand block, a title and the
 * screen's own content. Used by sign-in, password reset, set-password and session completion.
 */
@Component({
  selector: 'pcw-guest-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card" [attr.aria-labelledby]="'guest-title'">
      <div class="brand">
        <div class="mark"></div>
        <div><div class="name">Portico</div><div class="line">Construction Works</div></div>
      </div>
      <div class="intro">
        <h1 id="guest-title" class="title">{{ title() }}</h1>
        @if (sub()) { <p class="sub">{{ sub() }}</p> }
      </div>
      <ng-content/>
    </section>
    <div class="legal">Portico Construction Works</div>
  `,
  styles: [`
    :host {
      min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 22px;
      padding: 24px; background: var(--page); color: var(--text-1); font-family: var(--font); position: relative; overflow-y: auto;
    }
    .card {
      width: 420px; max-width: 100%; display: flex; flex-direction: column; gap: 20px; padding: 28px 28px 24px;
      border-radius: var(--r-card); background: var(--drawer); border: 1px solid var(--glass-border);
      box-shadow: none; animation: riseIn var(--dur-pop) var(--ease-out);
    }
    :host([wide]) .card { width: 560px; }
    .brand { display: flex; align-items: center; gap: 12px; }
    .mark { width: 40px; height: 40px; border-radius: var(--r-logo); background: var(--brand-mark) center / cover no-repeat; }
    .name { font-size: 20px; font-weight: 600; }
    .line { font-size: 12px; font-weight: 400; color: var(--text-4); letter-spacing: .3px; }
    .title { margin: 0; font-size: 24px; line-height: 32px; font-weight: 600; }
    .sub { font-size: 14px; font-weight: 400; color: var(--text-3); margin: 5px 0 0; line-height: 1.5; }
    .legal { font-size: 12px; font-weight: 400; color: var(--text-4); text-align: center; }
    @media (max-width: 767px) { .card { padding: 24px 16px; } :host { padding: 16px; } }
  `],
})
export class GuestCardComponent {
  readonly title = input('');
  readonly sub = input<string | null>(null);
}

/** Styles shared by the content inside a guest card. */
export const GUEST_FORM_STYLES = `
  form, .body { display: flex; flex-direction: column; gap: 20px; }
  .fields { display: flex; flex-direction: column; gap: 14px; }
  .server-error { margin: 0; color: var(--color-danger); font-size: 14px; }
  .done { margin: 0; padding: 12px 16px; border-radius: 8px; border: 1px solid var(--color-success); font-size: 14px; line-height: 20px; }
  .foot { font-size: 13px; color: var(--text-3); text-align: center; line-height: 1.5; }
  .foot a, a.link { color: var(--color-accent-ink); font-weight: 500; }
  .hint { margin: 0; font-size: 13px; color: var(--text-3); line-height: 1.5; }
`;
