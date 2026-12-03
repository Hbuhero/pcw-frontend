import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';
import {Tone, toneColor, toneSurface} from '../../helpers/tone';

/** Status pill: tone-coloured text on a tone-tinted surface. `<app-status-chip tone="amber">Draft</app-status-chip>` */
@Component({
  selector: 'app-status-chip',
  standalone: true,
  template: '<ng-content/>',
  styleUrl: './status-chip.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[style.--tone]': 'color()', '[style.--status-surface]': 'surface()', '[class]': "'s-' + size()"},
})
export class StatusChipComponent {
  readonly tone = input<Tone | string>('green');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  protected readonly color = computed(() => toneColor(this.tone()));
  protected readonly surface = computed(() => toneSurface(this.tone()));
}
