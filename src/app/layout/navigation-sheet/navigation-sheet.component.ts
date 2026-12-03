import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {MatIconButton} from '@angular/material/button';
import {MatIcon} from '@angular/material/icon';
import {SidebarComponent} from '../sidebar/sidebar.component';
import {NavModule} from '../sidebar/nav.model';

export interface NavigationSheetData {
  modules: NavModule[];
  prefix: string;
  active: string | null;
}

/** The sidebar in a left sheet for narrow screens; picking a link closes it. */
@Component({
  selector: 'pcw-navigation-sheet',
  standalone: true,
  imports: [SidebarComponent, MatIconButton, MatIcon],
  templateUrl: './navigation-sheet.component.html',
  styleUrl: './navigation-sheet.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavigationSheetComponent {
  protected readonly data = inject<NavigationSheetData>(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<NavigationSheetComponent>);
}
