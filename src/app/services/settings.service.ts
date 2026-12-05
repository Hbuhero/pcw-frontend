import {LoggingService} from './logging.service';
import {Injectable} from '@angular/core';
import {MatDialog, MatDialogConfig, MatDialogRef} from '@angular/material/dialog';
import moment from 'moment';
import {BehaviorSubject, Observable} from "rxjs";
import {OpenDialog} from "../shared/interfaces/global-interfaces";

@Injectable({
  providedIn: 'root',
})
export class SettingsService {
  trigger = 0;
  private dialogRefs = new Map<any, MatDialogRef<any>>();

  constructor(
    public dialog: MatDialog,
  ) {
  }

  closeDialog<T>(component: T): void {
    const dialogRef = this.dialogRefs.get(component);
    if (dialogRef) {
      dialogRef.close();
      this.dialogRefs.delete(component);
    }
  }

  closeAllDialogs() {
    this.dialog.closeAll();
  }

  storeDialogRef<T>(component: T, dialogRef: MatDialogRef<T>): void {
    this.dialogRefs.set(component, dialogRef);
  }


  getTableObjectValue(object: any, keyword: string) {
    const keyArray = keyword?.split('.');
    let value = object;

    if (keyArray?.length > 0) {
      keyArray?.forEach((key) => {
        if (value != null) {
          if (Object?.keys(value)?.findIndex(k => k === key) > -1) {
            value = value[key];
          } else {
            return null;
          }
        }
      });
    }
    return value;
  }

  formatDate(dateReceived, format: string = 'YYYY-MM-DD') {
    if (typeof dateReceived === 'string' && dateReceived !== '') {
      dateReceived = new Date(dateReceived);
    }
    return dateReceived ? moment(dateReceived).format(format) : undefined;
  }

  formatDateStartWithYearAndDash(date: string | number | Date, format: string = 'YYYY-MM-DD'): string {
    return this.formatDate(date, format);
  }

  to12Hour(time24: string) {
    const [hourStr, minute] = time24.split(":");
    let hour = parseInt(hourStr, 10);
    const ampm = hour >= 12 ? "PM" : "AM";

    hour = hour % 12 || 12; // convert 0 -> 12

    return `${hour}:${minute} ${ampm}`;
  }

  to24Hour(time12: string) {
    const [time, modifier] = time12.split(" ");
    let [hour, minute] = time.split(":").map(Number);

    if (modifier.toUpperCase() === "PM" && hour !== 12) hour += 12;
    if (modifier.toUpperCase() === "AM" && hour === 12) hour = 0;

    return `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`;
  }

  openDialogModal(dialog: OpenDialog): Observable<any> {
    const dialogConfig = new MatDialogConfig();
    const classes: string[] = ['rounded-xl'];
    if (dialog?.panelClass && dialog?.panelClass?.length > 0) {
      classes.push(...dialog?.panelClass);
    }
    dialogConfig.panelClass = classes;
    dialogConfig.disableClose = true;
    dialogConfig.autoFocus = 'dialog';
    dialogConfig.width = dialog?.width ? dialog?.width : '50%';
    // As DialogService: a wide dialog may use the window less a margin (Material's default caps it at 80vw),
    // and a tall one stays on screen and scrolls its surface instead of running off the bottom.
    dialogConfig.maxWidth = 'calc(100vw - 32px)';
    dialogConfig.maxHeight = 'calc(100dvh - 32px)';
    dialogConfig.data = dialog?.data;
    if (dialog?.position != null) {
      dialogConfig.position = dialog?.position;
    }
    if (dialog?.height != null) {
      dialogConfig.height = dialog?.height;
    }
    const dialogRef = this.dialog.open(dialog?.component, dialogConfig);

    // store dialog to make sure it available when you need to close it dynamically
    this.storeDialogRef(dialog.component, dialogRef);
    return dialogRef.afterClosed();
  }



  isNullOrUndefined(value: any) {
    return value === 'undefined' || value === 'null' || value === undefined || typeof value === 'undefined' || value === null || Number.isNaN(value)
      || (typeof value === 'object' && Object.keys(value).length === 0) || (typeof value === 'string' && value.trim().length === 0);

  }

  isArray = (val: any) => {
    if (val === null) {
      return false;
    }
    return Object.prototype.toString.call(val) === '[object Array]';
  }


  sortArray(array: any[], property: any, order: 'ASC' | 'DESC'): any[] {
    try {
      if (array === null || property === null) {
        return array;
      }
      const pos = order === 'ASC' ? 1 : -1;
      const neg = order === 'ASC' ? -1 : 1;
      return array.slice().sort((firstEl, secondEl) => {
        if (firstEl[property] < secondEl[property]) {
          return neg;
        }
        if (firstEl[property] > secondEl[property]) {
          return pos;
        }
        return 0;
      });
    } catch (e) {
      LoggingService.error(e);
      return [];
    }
  }




  removeDuplicates(array: any[], property: any = null): any[] {
    if (array === null) {
      return [];
    }
    return array.filter((item, index, self) => {
      if (property != null) {
        const clone = [...array];
        if (!clone[0].hasOwnProperty(property)) {
          throw new Error(`Could not find property [${property}] in Object Array`);
        }
        return index === self.findIndex((t) => (
          t[property] === item[property]
        ));
      } else {
        const _item = JSON.stringify(item);
        return index === array.findIndex(obj => {
          return JSON.stringify(obj) === _item;
        });
      }
    });
  }

}


export interface Year {
  name: string,
  value: number
}
