import {Injectable} from '@angular/core';
import {DialogPosition, MatDialog, MatDialogConfig} from '@angular/material/dialog';
import {lastValueFrom} from 'rxjs';
import {ConfirmService} from "../shared/ui/overlays/overlays.components";
import {DialogData} from "../common/interfaces/data.interfaces";

@Injectable({
  providedIn: 'root'
})
export class DialogService {

  dialogConfig = new MatDialogConfig();
  classes: string[] = [];

  constructor(
    public dialog: MatDialog,
    private confirmService: ConfirmService,
  ) {}

  openModal(
    input: {
      data: any,
      component: any,
      width?: string,
      panelClass?: string[],
      position?: DialogPosition,
      height?: string
    }
  ) {
    if (input?.panelClass?.length > 0) {
      this.classes.push(...input?.panelClass);
    }
    const customClasses = this.classes?.length > 0 ? this.classes : ['ea-dialog-panel'];
    this.dialogConfig.disableClose = false;
    this.dialogConfig.autoFocus = true;
    this.dialogConfig.width = input?.width ? input?.width : '60%';
    this.dialogConfig.data = input?.data;
    this.dialogConfig.panelClass = customClasses;
    if (input?.position != null) { this.dialogConfig.position = input?.position; }
    if (input?.height != null) { this.dialogConfig.height = input?.height; }
   return this.dialog.open(input?.component, this.dialogConfig);
  }

  /** Yes/no question in the kit ConfirmationDialog. Resolves true when confirmed. */
  confirmation(input?: DialogData, _config?: { width?: string, panelClass?: string[], position?: DialogPosition, height?: string }) {
    const yes = input?.buttons?.find(b => !!b.value)?.title;
    const no = input?.buttons?.find(b => !b.value)?.title;
    return this.confirmService.ask({
      title: input?.title || 'Are you sure?',
      message: input?.message,
      confirmLabel: yes || 'Continue',
      cancelLabel: no || 'Cancel',
    });
  }

  open(
    input: {
      data: any,
      component: any,
      width?: string,
      panelClass?: string[],
      position?: DialogPosition,
      height?: string
      disableClose?:boolean;
    }
  ) {
    if (input?.panelClass?.length > 0) {
      this.classes.push(...input?.panelClass);
    }
    const customClasses = this.classes?.length > 0 ? this.classes : ['ea-dialog-panel'];
    this.dialogConfig.disableClose = input?.disableClose ?? false;
    this.dialogConfig.autoFocus = true;
    this.dialogConfig.data = input?.data;
    this.dialogConfig.ariaModal = true;
    this.dialogConfig.panelClass = customClasses;
    if (input?.position != null) { this.dialogConfig.position = input?.position; }
    if (input?.height != null) { this.dialogConfig.height = input?.height; }

    return lastValueFrom(this.dialog.open(input?.component, this.dialogConfig).afterClosed())
  }

}

