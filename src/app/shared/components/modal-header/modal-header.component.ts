import {CdkDrag, CdkDragHandle} from '@angular/cdk/drag-drop';
import {
  afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, output, signal,
} from '@angular/core';
import {MatDialogRef} from '@angular/material/dialog';
import {requestClose} from '../../helpers/dialog-close';
import {MatIconButton} from '@angular/material/button';
import {MatIcon} from '@angular/material/icon';
import {MatTooltip} from '@angular/material/tooltip';
import {Tone, toneColor} from '../../helpers/tone';

/**
 * NCC's dialog header: title, close button, and the title bar drags the dialog around.
 * Inside a MatDialog the close button closes it after emitting `closeModal`, so a dialog
 * component needs no close handler of its own. PCW additions: a tone kicker and a sub-line.
 */
@Component({
  selector: 'app-modal-header',
  standalone: true,
  imports: [CdkDrag, CdkDragHandle, MatIconButton, MatIcon, MatTooltip],
  templateUrl: './modal-header.component.html',
  styleUrl: './modal-header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModalHeaderComponent {
  readonly title = input('');
  readonly kicker = input<string | null>(null);
  readonly tone = input<Tone | string>('accent');
  readonly sub = input<string | null>(null);
  readonly closable = input(true);
  readonly closeModal = output<boolean>();

  private readonly ref = inject(MatDialogRef, {optional: true});
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Centred dialogs drag by their title; side sheets and inline use stay put. */
  protected readonly draggable = signal(false);
  protected readonly kickerColor = computed(() => toneColor(this.tone()));

  constructor() {
    afterNextRender(() => this.draggable.set(!!this.ref && !this.host.nativeElement.closest('.pcw-sheet')));
  }

  closeOpenModal(): void {
    this.closeModal.emit(true);
    if (this.ref) void requestClose(this.ref);
  }
}
