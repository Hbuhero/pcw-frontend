import {ChangeDetectionStrategy, Component, input, output} from '@angular/core';
import {MatButton} from '@angular/material/button';
import {MatIcon} from '@angular/material/icon';

/** NCC's inline empty state inside a card or table: says what to do next, with an optional add button. */
@Component({
  selector: 'app-empty-data',
  standalone: true,
  imports: [MatButton, MatIcon],
  templateUrl: './empty-data.component.html',
  styleUrl: './empty-data.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyDataComponent {
  readonly emptyTitle = input('Nothing here yet');
  readonly emptyDescription = input<string | null>(null);
  readonly btnTitle = input('Add one');
  readonly showAddBtn = input(false);
  readonly icon = input<string | null>(null);
  readonly onAdd = output<void>();
}
