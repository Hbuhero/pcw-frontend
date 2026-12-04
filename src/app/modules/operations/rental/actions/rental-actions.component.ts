import {ChangeDetectionStrategy, Component, computed, inject, input, output} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {hireChain} from '../../../../shared/helpers/hire-chain.helper';
import {darDate} from '../../../../shared/helpers/operational-date.helper';
import {AccessService} from '../../../../services/access.service';
import {DialogService} from '../../../../services/dialog.service';
import {RentalPreview} from '../../../../store/entities/rental/rental.model';
import {AssignmentResponse} from '../../../../services/work-log.service';
import {RentalAction, RentalActionData, RentalActionDialogComponent} from './rental-action-dialog/rental-action-dialog.component';

export type {RentalAction} from './rental-action-dialog/rental-action-dialog.component';
export interface RentalActionItem {action: RentalAction; label: string; tone?: 'danger';}

/** The actions on an active rental, as buttons; each opens its dialog. `open()` lets a host with its own menu reuse the dialogs. */
@Component({
  selector: 'pcw-rental-actions',
  host: {'[class.dialogs-only]': '!showButtons()'},
  standalone: true,
  imports: [MatButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './rental-actions.component.html',
  styleUrl: './rental-actions.component.scss',
})
export class RentalActionsComponent {
  readonly rental = input<RentalPreview | null>(null);
  /** False when a host (e.g. the work log's menu) lists the actions itself and only needs the dialogs. */
  readonly showButtons = input(true);
  readonly assignments = input<AssignmentResponse[]>([]);
  readonly changed = output<void>();
  private readonly access = inject(AccessService);
  private readonly dialog = inject(DialogService);

  /** The actions the current user can take on this rental now, in display order. */
  readonly available = computed<RentalActionItem[]>(() => {
    const record = this.rental();
    if (!record || record.status !== 'ACTIVE' || !this.access.can('can_manage_rentals')) return [];
    const today = darDate();
    const canRelease = record.items.some(item => hireChain(item, today).some(link => !link.endDate || link.endDate >= today));
    const canReturn = record.items.some(item => !(item.hirePeriods || []).some(row => !row.endDate || row.endDate >= today));
    return [
      {action: 'EXTEND', label: record.endDate ? 'Change planned end date' : 'Set planned end date'},
      ...(canRelease ? [{action: 'RELEASE' as const, label: 'Release a machine'}] : []),
      ...(canReturn ? [{action: 'RETURN' as const, label: 'Return a machine'}] : []),
      {action: 'END', label: 'End rental'},
      {action: 'CANCEL', label: 'Cancel rental', tone: 'danger'},
    ];
  });

  async open(action: RentalAction): Promise<void> {
    const rental = this.rental(); if (!rental) return;
    const saved = await this.dialog.open<boolean, RentalActionData>({component: RentalActionDialogComponent, data: {action, rental}, width: '560px'});
    if (saved) this.changed.emit();
  }
}
