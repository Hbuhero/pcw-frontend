import {ChangeDetectionStrategy, Component, ElementRef, inject, input, output, signal} from '@angular/core';
import {MatButton} from '@angular/material/button';
import {MatDialogRef} from '@angular/material/dialog';
import {requestClose} from '../../helpers/dialog-close';
import {MatIcon} from '@angular/material/icon';
import {MatProgressSpinner} from '@angular/material/progress-spinner';

/**
 * NCC's save area: Cancel + Save, an optional "are you sure?" step before saving, and a busy state.
 * Same inputs and outputs as NCC. Inside a MatDialog, Cancel also closes the dialog, so a dialog
 * only handles `save`. While saving, the buttons stay where they are and Save spins, instead of
 * NCC's swap to a loader, so the footer doesn't jump.
 */
@Component({
  selector: 'app-save-area',
  standalone: true,
  imports: [MatButton, MatIcon, MatProgressSpinner],
  templateUrl: './save-area.component.html',
  styleUrl: './save-area.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[class.bordered]': 'bordered()', '[style.justify-content]': 'justify()'},
})
export class SaveAreaComponent {
  readonly saveDisabled = input(false);
  readonly cancelDisabled = input(false);
  readonly confirmFirst = input(false);
  readonly showCancel = input(true);
  readonly cancelConfirmFirst = input(false);
  readonly saveText = input('Save');
  readonly saveColor = input<'primary' | 'warn'>('primary');
  readonly saveIcon = input<string | null>('check');
  /** True inside a <form>: Save becomes the submit button, so Enter submits. */
  readonly isSubmit = input(false);
  readonly cancelText = input('Cancel');
  readonly confirmText = input('Are you sure you want to perform this action?');
  readonly cancelConfirmText = input('Discard your changes?');
  readonly loadingMessage = input('Saving…');
  readonly savingData = input(false);
  readonly hideSave = input(false);
  readonly buttonPosition = input<'right' | 'center' | 'left'>('right');
  readonly bordered = input(true);

  readonly save = output<void>();
  readonly firstButtonClick = output<void>();
  readonly cancelShowConfirm = output<void>();
  readonly cancelShowCancelConfirm = output<void>();
  readonly cancel = output<void>();

  protected readonly showConfirm = signal(false);
  protected readonly showCancelConfirm = signal(false);
  private readonly ref = inject(MatDialogRef, {optional: true});
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);

  protected justify(): string {
    return {left: 'flex-start', center: 'center', right: 'flex-end'}[this.buttonPosition()];
  }

  onSave(sendRequest = false): void {
    if (this.confirmFirst() && sendRequest) {
      this.firstButtonClick.emit();
      this.showConfirm.set(true);
      return;
    }
    // "Yes, continue" submits the form itself rather than being a submit button: hiding the
    // confirm row removes that button during the click, and a removed button submits nothing.
    if (this.isSubmit()) this.host.nativeElement.closest('form')?.requestSubmit();
    this.showConfirm.set(false);
    this.save.emit();
  }

  onCancelShowConfirm(): void {
    this.showConfirm.set(false);
    this.cancelShowConfirm.emit();
  }

  onCancelShowCancelConfirm(): void {
    this.showCancelConfirm.set(false);
    this.cancelShowCancelConfirm.emit();
  }

  onClose(sendRequest = false): void {
    if (this.cancelConfirmFirst() && sendRequest) {
      this.showCancelConfirm.set(true);
      return;
    }
    this.showCancelConfirm.set(false);
    this.cancel.emit();
    if (this.ref) void requestClose(this.ref);
  }
}
