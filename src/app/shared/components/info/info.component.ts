import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';
import {MatIcon} from '@angular/material/icon';
import {Tone, toneColor, toneSurface} from '../../helpers/tone';

/** NCC's info strip: icon + one line of guidance, with projected actions on the right. */
@Component({
  selector: 'app-info',
  standalone: true,
  imports: [MatIcon],
  templateUrl: './info.component.html',
  styleUrl: './info.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[style.--tone]': 'color()', '[style.--tone-surface]': 'surface()', role: 'note'},
})
export class InfoComponent {
  readonly info = input('');
  readonly icon = input('info');
  readonly tone = input<Tone>('accent');
  protected readonly color = computed(() => toneColor(this.tone()));
  protected readonly surface = computed(() => toneSurface(this.tone()));
}
