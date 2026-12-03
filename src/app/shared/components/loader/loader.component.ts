import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {MatProgressBar} from '@angular/material/progress-bar';

/** NCC's loader: a progress bar and a message. `inline` lets it share a row with other content. */
@Component({
  selector: 'app-loader',
  standalone: true,
  imports: [MatProgressBar],
  templateUrl: './loader.component.html',
  styleUrl: './loader.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[class.inline]': 'inline()'},
})
export class LoaderComponent {
  readonly loading = input(true);
  readonly message = input<string | null>('Loading…');
  readonly progressMode = input<'determinate' | 'indeterminate'>('indeterminate');
  readonly progressValue = input(0);
  readonly showMessage = input(true);
  readonly inline = input(false);
}
