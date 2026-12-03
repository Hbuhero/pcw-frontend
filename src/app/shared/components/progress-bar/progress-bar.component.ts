import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';

/**
 * NCC's progress bar: `[progress]` in percent, coloured red → amber → green by how far along
 * it is (NCC's 40/70 bands, PCW's tones). `color` overrides the band; `showLabel` hides the %.
 */
@Component({
  selector: 'app-progress-bar',
  standalone: true,
  templateUrl: './progress-bar.component.html',
  styleUrl: './progress-bar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[style.--tone]': 'tone()'},
})
export class ProgressBarComponent {
  readonly progress = input(0);
  readonly color = input<string | null>(null);
  readonly showLabel = input(true);
  protected readonly clamped = computed(() => Math.max(0, Math.min(100, Math.round(this.progress() ?? 0))));
  protected readonly tone = computed(() => {
    if (this.color()) return this.color()!;
    const p = this.clamped();
    return p < 40 ? 'var(--rose)' : p < 70 ? 'var(--amber)' : 'var(--green)';
  });
}
