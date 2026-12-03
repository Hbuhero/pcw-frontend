import {ChangeDetectionStrategy, Component, input, model} from '@angular/core';
import {MatIconButton} from '@angular/material/button';
import {MatFormField, MatLabel, MatPrefix, MatSuffix} from '@angular/material/form-field';
import {MatIcon} from '@angular/material/icon';
import {MatInput} from '@angular/material/input';

/**
 * The list search box: a mat-form-field with a search icon and a clear button.
 * `<app-search-field [value]="list.search()" (valueChange)="list.setSearch($event)"/>` or `[(value)]`.
 * Debouncing is the list's job (pagedList waits 300 ms), so this emits every keystroke.
 */
@Component({
  selector: 'app-search-field',
  standalone: true,
  imports: [MatFormField, MatLabel, MatPrefix, MatSuffix, MatInput, MatIcon, MatIconButton],
  templateUrl: './search-field.component.html',
  styleUrl: './search-field.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchFieldComponent {
  readonly value = model('');
  readonly label = input<string | null>(null);
  readonly placeholder = input('Search');
  readonly disabled = input(false);
}
