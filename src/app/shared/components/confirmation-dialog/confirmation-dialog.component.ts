import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {MatButton} from '@angular/material/button';
import {MAT_DIALOG_DATA, MatDialogClose} from '@angular/material/dialog';
import {MatIcon} from '@angular/material/icon';
import type {DialogButtons, DialogData} from '../../../services/dialog.service';
import {toneColor, toneSurface} from '../../helpers/tone';

/**
 * NCC's confirmation dialog, opened through `DialogService.confirmation({...})`.
 * Each button closes the dialog with its value; the service resolves true only for confirm.
 * NCC's explicit `buttons` still work; otherwise confirmLabel/cancelLabel build them.
 */
@Component({
  selector: 'app-confirmation-dialog',
  standalone: true,
  imports: [MatButton, MatDialogClose, MatIcon],
  templateUrl: './confirmation-dialog.component.html',
  styleUrl: './confirmation-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmationDialogComponent {
  protected readonly data = inject<DialogData>(MAT_DIALOG_DATA) ?? {};
  protected readonly title = this.data.title || 'Are you sure?';
  protected readonly tone = this.data.tone || 'accent';
  protected readonly icon = this.data.icon || (this.tone === 'rose' || this.tone === 'amber' ? 'alert' : 'check');
  protected readonly color = toneColor(this.tone);
  protected readonly surface = toneSurface(this.tone);
  protected readonly destructive = this.tone === 'rose';
  protected readonly buttons = computed<DialogButtons[]>(() => {
    if (this.data.buttons?.length) return this.data.buttons;
    const confirm = {title: this.data.confirmLabel || 'Confirm', value: true};
    const cancel = this.data.cancelLabel === null ? [] : [{title: this.data.cancelLabel || 'Cancel', value: false}];
    return [...cancel, confirm];
  });
}
