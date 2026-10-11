import {Injectable} from '@angular/core';
import {AuthService} from "./auth.service";
import {SettingsService} from "./settings.service";
import {
  SessionTimeoutWarnDialogComponent
} from "../shared/components/session-timeout-warn-dialog/session-timeout-warn-dialog.component";
import {environment} from "../../environments/environment";
import {StorageService} from "./storage.service";

@Injectable({
  providedIn: 'root'
})
export class InactivityTimerService {

  // 10 second countdown shown before the user is logged out
  private readonly countDownInMls = 10000;

  private logoutTimeout: any;
  private warnTimeout: any;

  constructor(
    private authService: AuthService,
    private settingsService: SettingsService,
    private storageService: StorageService,
  ) {
  }

  startTimer(): void {
    this.resetTimer();
    const expiryTime: number = environment.SESSION_TIMEOUT;

    // make sure user is logged in
    if (!!this.storageService.get('currentClient')) {
      // popout warn modal just before the session expires
      if (expiryTime > this.countDownInMls) {
        const openSessionModalIn = expiryTime - this.countDownInMls;
        this.warnTimeout = setTimeout(() => {
          this.settingsService.openDialogModal({
            width: '420px',
            component: SessionTimeoutWarnDialogComponent,
            data: this.countDownInMls
          });
        }, openSessionModalIn);
      }

      // logout in case of inactivity
      this.logoutTimeout = setTimeout(() => {
        this.authService.logout();
        this.settingsService.closeAllDialogs();
      }, expiryTime);
    }
  }

  resetTimer(): void {
    if (this.logoutTimeout) {
      clearTimeout(this.logoutTimeout);
    }
    if (this.warnTimeout) {
      clearTimeout(this.warnTimeout);
    }
    this.settingsService.closeDialog(SessionTimeoutWarnDialogComponent);
  }

  refreshUserActivity(): void {
    this.startTimer();
  }
}