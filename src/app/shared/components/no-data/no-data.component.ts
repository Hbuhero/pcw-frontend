import {ChangeDetectionStrategy, Component, input, output} from '@angular/core';
import {MatButton} from '@angular/material/button';
import {MatIcon} from '@angular/material/icon';

/**
 * NCC's full-panel "nothing to show" state. NCC had title + noDataIcon; PCW adds an icon choice,
 * a kicker, guidance text and an optional action.
 */
@Component({
  selector: 'app-no-data',
  standalone: true,
  imports: [MatButton, MatIcon],
  templateUrl: './no-data.component.html',
  styleUrl: './no-data.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NoDataComponent {
  readonly title = input('No records in this scope');
  readonly noDataIcon = input(true);
  readonly icon = input('file');
  readonly kicker = input<string | null>('NO RECORDS');
  readonly description = input<string | null>(null);
  readonly actionLabel = input<string | null>(null);
  readonly actionIcon = input<string | null>(null);
  readonly action = output<void>();
}
