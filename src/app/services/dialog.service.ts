import {ComponentType} from '@angular/cdk/portal';
import {inject, Injectable} from '@angular/core';
import {DialogPosition, MatDialog, MatDialogConfig, MatDialogRef} from '@angular/material/dialog';
import {filter, lastValueFrom} from 'rxjs';
import {Tone} from '../shared/helpers/tone';
import {ConfirmationDialogComponent} from '../shared/components/confirmation-dialog/confirmation-dialog.component';
import {requestClose} from '../shared/helpers/dialog-close';

export type {DialogCloseGuard} from '../shared/helpers/dialog-close';
export {requestClose} from '../shared/helpers/dialog-close';

/** NCC's DialogData, plus the PCW tone/labels the confirmation dialog draws with. */
export interface DialogButtons {
  title?: string;
  value?: unknown;
}

export interface DialogData {
  title?: string;
  message?: string;
  icon?: string;
  /** rose = destructive, amber = caution; colours the icon tile and the confirm button. */
  tone?: Tone;
  confirmLabel?: string;
  /** null hides the cancel button (acknowledge-only). */
  cancelLabel?: string | null;
  /** NCC style: explicit buttons; each closes the dialog with its value. Wins over the labels. */
  buttons?: DialogButtons[];
}

/** NCC's open() input, typed. */
export interface DialogInput<D = unknown> {
  component: ComponentType<unknown>;
  data?: D;
  width?: string;
  height?: string;
  panelClass?: string[];
  position?: DialogPosition;
  /** Default true: a stray click on the backdrop never throws away a half-filled form. */
  disableClose?: boolean;
  /** Default true. False when a route guard should decide instead (the sheet holds a draft). */
  closeOnNavigation?: boolean;
}

export type SheetInput<D = unknown> = Omit<DialogInput<D>, 'position' | 'height'> & {side?: 'left' | 'right'};

/** App-wide MatDialog defaults (provided as MAT_DIALOG_DEFAULT_OPTIONS in AppModule). */
export const DIALOG_DEFAULTS: MatDialogConfig = {
  // The dialog itself takes focus, not its first tabbable element: that is the header's close button, which
  // opened every form with a focus ring (and its tooltip) on ✕. Tab still reaches it; Escape still closes.
  autoFocus: 'dialog',
  restoreFocus: true,
  maxWidth: 'calc(100vw - 32px)',
  maxHeight: 'calc(100dvh - 32px)',
  panelClass: 'pcw-dialog',
};

/**
 * NCC's DialogService: every dialog is its own component, opened with data and answering with
 * a result. `const saved = await dialog.open<Role>({component: RoleFormComponent, data: role});`
 *
 * Differs from NCC on purpose:
 *  - a fresh config per call. NCC kept one shared MatDialogConfig and pushed panel classes onto a
 *    shared array, so classes and positions from one dialog leaked into the next.
 *  - Escape still closes. NCC set disableClose to stop backdrop clicks losing a form, which also
 *    switched Escape off; here only the backdrop is ignored.
 *  - sheet() for side panels (PCW's drawers) on the same machinery.
 */
@Injectable({providedIn: 'root'})
export class DialogService {
  readonly dialog = inject(MatDialog);

  /** Open a component; resolves with what it closed with (undefined if dismissed). */
  open<R = unknown, D = unknown>(input: DialogInput<D>): Promise<R | undefined> {
    return lastValueFrom(this.ref<R, D>(input).afterClosed());
  }

  /** NCC name for a fire-and-forget open. */
  openModal<D = unknown>(input: DialogInput<D>): void {
    this.ref(input);
  }

  /** The MatDialogRef, for callers that need to react before it closes. */
  ref<R = unknown, D = unknown>(input: DialogInput<D>): MatDialogRef<unknown, R> {
    const ref = this.dialog.open<unknown, D, R>(input.component, {
      ...DIALOG_DEFAULTS,
      data: input.data,
      width: input.width ?? '560px',
      height: input.height,
      position: input.position,
      disableClose: input.disableClose ?? true,
      closeOnNavigation: input.closeOnNavigation ?? true,
      panelClass: ['pcw-dialog', ...(input.panelClass ?? [])],
    });
    if (input.disableClose ?? true) this.escapeCloses(ref);
    return ref;
  }

  /** A full-height panel from the side: detail views and filters (PCW's drawers). */
  sheet<R = unknown, D = unknown>(input: SheetInput<D>): Promise<R | undefined> {
    return lastValueFrom(this.sheetRef<R, D>(input).afterClosed());
  }

  /** sheet() returning the MatDialogRef, e.g. so a route guard can ask the open sheet's canClose(). */
  sheetRef<R = unknown, D = unknown>(input: SheetInput<D>): MatDialogRef<unknown, R> {
    const side = input.side ?? 'right';
    const ref = this.dialog.open<unknown, D, R>(input.component, {
      ...DIALOG_DEFAULTS,
      data: input.data,
      width: input.width ?? '480px',
      maxWidth: '100vw',
      height: '100dvh',
      maxHeight: '100dvh',
      position: side === 'right' ? {right: '0', top: '0'} : {left: '0', top: '0'},
      disableClose: input.disableClose ?? true,
      closeOnNavigation: input.closeOnNavigation ?? true,
      panelClass: ['pcw-sheet', `pcw-sheet-${side}`, ...(input.panelClass ?? [])],
    });
    if (input.disableClose ?? true) this.escapeCloses(ref);
    return ref;
  }

  /** Yes/no question; resolves true only on confirm. NCC signature. */
  async confirmation(input?: DialogData, config?: {width?: string; panelClass?: string[]; position?: DialogPosition}): Promise<boolean> {
    const result = await this.open<unknown, DialogData>({
      component: ConfirmationDialogComponent,
      data: input ?? {},
      width: config?.width ?? '440px',
      panelClass: config?.panelClass,
      position: config?.position,
      disableClose: false,
    });
    return result === true;
  }

  /**
   * More than yes/no: resolves with the value of the button pressed, or undefined if dismissed.
   * `await dialog.choose<'save' | 'skip'>({title: 'Save changes?', buttons: [{title: 'Cancel'}, {title: 'Skip', value: 'skip'}, {title: 'Save', value: true}]})`
   * The button whose value is `true` is drawn as the primary one.
   */
  choose<T>(input: DialogData & {buttons: DialogButtons[]}, config?: {width?: string}): Promise<T | true | undefined> {
    return this.open<T | true, DialogData>({component: ConfirmationDialogComponent, data: input, width: config?.width ?? '480px', disableClose: false});
  }

  /** Acknowledge-only notice with a single button. */
  notify(input: Omit<DialogData, 'cancelLabel' | 'buttons'>): Promise<boolean> {
    return this.confirmation({confirmLabel: 'Close', ...input, cancelLabel: null});
  }

  closeAll(): void {
    this.dialog.closeAll();
  }

  /** disableClose switches Escape off along with the backdrop; this turns Escape back on, through the guard. */
  private escapeCloses(ref: MatDialogRef<unknown, unknown>): void {
    ref.keydownEvents().pipe(filter(e => e.key === 'Escape' && !e.defaultPrevented)).subscribe(() => void requestClose(ref));
  }
}
