import {ChangeDetectionStrategy, Component, input, output} from '@angular/core';
import {Tone, toneColor} from '../../helpers/tone';

/**
 * A small stat box: label, value, optional sub-line. `clickable` makes it a real button target
 * (role, tab stop, Enter/Space), which the ea- version left mouse-only.
 */
@Component({
  selector: 'app-counter-card',
  standalone: true,
  templateUrl: './counter-card.component.html',
  styleUrl: './counter-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.panel]': "variant() === 'panel'", '[class.clickable]': 'clickable()',
    '[attr.role]': "clickable() ? 'button' : null", '[attr.tabindex]': 'clickable() ? 0 : null',
    '(click)': 'clickable() && activate.emit()', '(keydown.enter)': 'clickable() && activate.emit()',
    '(keydown.space)': 'press($event)',
  },
})
export class CounterCardComponent {
  readonly label = input('');
  readonly value = input<string | number>('');
  readonly sub = input<string | null>(null);
  readonly tone = input<Tone | string | null>(null);
  readonly variant = input<'compact' | 'panel'>('compact');
  readonly clickable = input(false);
  readonly activate = output<void>();
  protected readonly toneColor = toneColor;

  protected press(event: Event): void {
    if (!this.clickable()) return;
    event.preventDefault();
    this.activate.emit();
  }
}
