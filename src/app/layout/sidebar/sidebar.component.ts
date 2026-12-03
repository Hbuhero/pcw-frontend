import {ChangeDetectionStrategy, Component, input, output} from '@angular/core';
import {MatIcon} from '@angular/material/icon';
import {RouterLink} from '@angular/router';
import {NavModule} from './nav.model';

/** The dark navigation rail: brand, then modules grouped under headings. Links stay real links. */
@Component({
  selector: 'pcw-sidebar',
  standalone: true,
  imports: [RouterLink, MatIcon],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarComponent {
  readonly title = input('Portico');
  readonly subtitle = input('Construction Works');
  readonly modules = input<NavModule[]>([]);
  readonly active = input<string | null>(null);
  readonly prefix = input('');
  readonly select = output<string>();
}
