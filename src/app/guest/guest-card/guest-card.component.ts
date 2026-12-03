import {ChangeDetectionStrategy, Component, input} from '@angular/core';

/**
 * The signed-out frame: a centred card on the page gradient with the brand block, a title and the
 * screen's own content. Used by sign-in, password reset, set-password and session completion.
 */
@Component({
  selector: 'pcw-guest-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './guest-card.component.html',
  styleUrl: './guest-card.component.scss',
})
export class GuestCardComponent {
  readonly title = input('');
  readonly sub = input<string | null>(null);
}
