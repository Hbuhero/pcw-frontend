import {inject, Injectable} from '@angular/core';
import {Router, UrlTree} from '@angular/router';
import {catchError} from 'rxjs/operators';
import {of} from 'rxjs';
import {MatSnackBar, MatSnackBarConfig} from '@angular/material/snack-bar';
import {MatDialog} from '@angular/material/dialog';
import {ResponseCodeService} from './response-code.service';
import moment from 'moment';
import {DialogData} from '../common/interfaces/global-interfaces';
import {ConfirmService} from '../shared/ui/overlays/overlays.components';

type SnackKind = 'ok' | 'warn' | 'bad' | 'info';

/**
 * Toasts and confirmations in the Portico Construction Works style. Snack-bars are glass pills with a status
 * dot (green ok / amber warning / rose failure); confirmations use the kit ConfirmationDialog.
 */
@Injectable({
  providedIn: 'root'
})
export class NotificationService {

  private readonly router: Router = inject(Router);
  private readonly snackbar: MatSnackBar = inject(MatSnackBar);
  private readonly responseCodeService: ResponseCodeService = inject(ResponseCodeService);
  private readonly dialog: MatDialog = inject(MatDialog);
  private readonly confirmService = inject(ConfirmService);

  success(message: string) {
    return this.successSnackbar(message);
  }

  warning(message: string) {
    return this.warningSnackbar(message);
  }

  determineSnackbar(data: { code: string | number; description: string; }) {
    const code = Number(data.code);
    if (code === 9000) {
      this.successSnackbar(data?.description);
    } else if (code >= 9002 && code <= 9023) {
      this.errorSnackbar(data?.description + ' · ' + data?.code);
    } else {
      this.warningSnackbar(data?.description + ' · ' + data?.code);
    }
  }

  confirmationSnackbar(message: string, action?: string) {
    return this.open(message, action, 'ok', {horizontalPosition: 'center'});
  }

  /**
   * Ask a yes/no question. Resolves to `{isConfirmed, dismiss}` so older callers written
   * against SweetAlert keep working.
   */
  async confirmation(input?: DialogData): Promise<{ isConfirmed: boolean; dismiss: boolean; value: boolean }> {
    const yes = input?.buttons?.find(b => !!b.value)?.title;
    const no = input?.buttons?.find(b => !b.value)?.title;
    const ok = await this.confirmService.ask({
      title: input?.title || 'Are you sure?',
      message: input?.message,
      confirmLabel: yes || 'Continue',
      cancelLabel: no || 'Cancel',
      tone: 'accent',
    });
    return {isConfirmed: ok, dismiss: !ok, value: ok};
  }

  successSnackbar(message: string, action?: string) {
    return this.open(message, action, 'ok');
  }

  errorSnackbar(message: string, action?: string) {
    return this.open(message, action, 'bad');
  }

  warningSnackbar(message: string, action?: string) {
    return this.open(message, action, 'warn');
  }

  internetSnackbar(message: string, action?: string) {
    return this.open(message, action, 'warn', {horizontalPosition: 'center'});
  }

  successMessage(message: string, duration?: number, action?: string, closeDialog: boolean = true) {
    if (closeDialog) this.dialog.closeAll();
    return this.open(message, action, 'ok', {duration: duration ?? 2500});
  }

  errorMessage(message: string, action?: string, duration?: number) {
    return this.open(message, action, 'bad', {duration: duration ?? 7000});
  }

  successMessageWithRedirect(message: string, route: string | UrlTree) {
    const response = this.open(message, '', 'ok', {duration: 3000, horizontalPosition: 'center'});
    return response ? this.router.navigateByUrl(route) : null;
  }

  catchError(message: string, action?: string) {
    return catchError(() => {
      this.open(message, action, 'bad');
      return of([]);
    });
  }

  handleErrorMessage(data: any) {
    const responseCode = this.responseCodeService.getCodeDescription(data?.code);
    const message = responseCode[0]?.code + ' · ' + responseCode[0]?.description;
    return this.errorMessage(message);
  }

  formatDate(dateReceived: any, format: string = 'YYYY-MM-DD') {
    if (typeof dateReceived === 'string' && dateReceived !== '') {
      dateReceived = new Date(dateReceived);
    }
    return dateReceived ? moment(dateReceived).format(format) : undefined;
  }

  formatDateTime(dateReceived: any, format: string = 'YYYY-MM-DD HH:mm') {
    if (typeof dateReceived === 'string' && dateReceived !== '') {
      dateReceived = new Date(dateReceived);
    }
    return dateReceived ? moment(dateReceived).format(format) : undefined;
  }

  private open(message: string, action: string | undefined, kind: SnackKind, extra: MatSnackBarConfig = {}) {
    return this.snackbar.open(message, action, {
      duration: 2500,
      horizontalPosition: 'right',
      verticalPosition: 'top',
      panelClass: kind === 'info' ? [] : ['ea-snack-' + kind],
      ...extra,
    });
  }
}
