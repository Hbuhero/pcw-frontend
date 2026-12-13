import {ChangeDetectionStrategy, Component, computed, inject, input, output} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {darDate} from '../../../../shared/helpers/operational-date.helper';
import {RentalActionItem, rentalActionItems} from '../../../../shared/helpers/rental-actions.helper';
import {AuthService} from '../../../../services/auth.service';
import {DialogService} from '../../../../services/dialog.service';
import {RentalAction, RentalPreview} from '../../../../store/entities/rental/rental.model';
import {RentalActionDialogComponent, RentalActionDialogData} from '../rental-action-dialog/rental-action-dialog.component';

export type {RentalAction} from '../../../../store/entities/rental/rental.model';
export type {RentalActionItem} from '../../../../shared/helpers/rental-actions.helper';

/** The actions on an active rental, as buttons; each opens its dialog. `open()` lets a host with its own menu reuse the dialogs. */
@Component({
  selector: 'rental-action-buttons',
  host: {'[class.dialogs-only]': '!showButtons()'},
  standalone: true,
  imports: [MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './rental-action-buttons.component.html',
  styleUrl: './rental-action-buttons.component.scss',
})
export class RentalActionButtonsComponent {
  readonly rental = input<RentalPreview | null>(null);
  /** False when a host (e.g. the work log's menu) lists the actions itself and only needs the dialogs. */
  readonly showButtons = input(true);
  readonly changed = output<void>();
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(DialogService);

  /** The actions the current user can take on this rental now, in display order. */
  readonly available = computed<RentalActionItem[]>(() =>
    this.auth.hasPermission('can_manage_rentals') ? rentalActionItems(this.rental(), darDate()) : []);

  async open(action: RentalAction): Promise<void> {
    const rental = this.rental();
    if (!rental) return;
    const saved = await this.dialog.open<boolean, RentalActionDialogData>({component: RentalActionDialogComponent, data: {action, rental}, width: '560px'});
    if (saved) this.changed.emit();
  }
}
