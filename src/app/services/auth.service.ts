import {LoggingService} from './logging.service';
import {environment} from '../../environments/environment';
import {Injectable} from '@angular/core';
import {HttpClient, HttpHeaders} from '@angular/common/http';
import {NgxPermissionsService} from 'ngx-permissions';
import {BehaviorSubject, firstValueFrom} from 'rxjs';
import {NotificationService} from './notification.service';
import {MatDialog} from '@angular/material/dialog';
import {AuthTokenModel, BaseResponse, ResponseObject} from '../common/interfaces/global-interfaces';
import {StorageService} from './storage.service';
import {Router} from '@angular/router';
import {GraphqlService} from './graphql.service';
import * as fromAuthUserGql from '../store/entities/uaa/auth-user.graphql';
import {Store} from '@ngrx/store';
import {AppState} from '../store';
import {AuthUserActions} from '../store/entities/uaa/auth-user.actions';
import {AuthUserProfile} from '../store/entities/uaa/auth-user.model';
import {FORGOT_PASSWORD_MUTATION} from "../store/entities/user-management/system-user/user.graphql";

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private userSubject = new BehaviorSubject<AuthUserProfile | null>(null);
  user$ = this.userSubject.asObservable();
  private isLoggedInSubject = new BehaviorSubject<boolean>(false);
  isLoggedIn$ = this.isLoggedInSubject.asObservable();
  private refreshTokenTimeout: any;
  private isRefreshing = false;

  // Maximum setTimeout delay (~24.8 days in milliseconds)
  private readonly MAX_TIMEOUT_MS = 2147483647;
  // Recheck token status every 24 hours when the expiry is far away
  private readonly RECHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;
  // Refresh the access token 60 seconds before it expires
  private readonly ACCESS_REFRESH_BUFFER_SECONDS = 60;

  constructor(
    private store: Store<AppState>,
    private http: HttpClient,
    private permissionsService: NgxPermissionsService,
    private storageService: StorageService,
    public dialog: MatDialog,
    private notificationService: NotificationService,
    private router: Router,
    private apollo: GraphqlService
  ) {
    const storedUser = this.storageService.get('userProfile');
    if (storedUser) {
      this.userSubject.next(storedUser);
      this.isLoggedInSubject.next(true);
      // Schedule the refresh timer when the app loads (user was already logged in)
      this.monitorRefreshToken();
    }
  }

  async login(formData: any): Promise<AuthTokenModel> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      Accept: 'application/json',
    });

    try {
      const tokenDetails = await firstValueFrom(
        this.http.post<AuthTokenModel>(environment.AUTH_SERVER_URL + '/api/auth/login/', formData, {headers})
      );
      if (tokenDetails?.access_token) {
        this.persistAuthTokens(tokenDetails);
      }
      return tokenDetails;
    } catch (e: any) {
      LoggingService.error('Login error:', e);
      throw e;
    }
  }

  /**
   * Single place that stores the access/refresh tokens, their expiry times and
   * schedules the automatic refresh. Used by every auth flow (login, refresh, Google, Apple).
   */
  persistAuthTokens(details: AuthTokenModel): void {
    this.storageService.set('currentClient', details.access_token);
    this.storageService.set('refreshToken', details.refresh_token);
    this.storageService.set('expiry', details.access_expires_at);
    this.storageService.set('refreshExpiry', details.refresh_expires_at);
    this.storageService.set('userType', details?.user?.user_type);

    this.monitorRefreshToken();
  }

  async refreshToken(): Promise<AuthTokenModel> {
    const token = this.storageService.get('currentClient');
    const refresh = this.storageService.get('refreshToken');

    if (!token || !refresh || this.isRefreshing) {
      return undefined;
    }

    this.isRefreshing = true;

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      Accept: 'application/json',
    });

    try {
      const tokenDetails = await firstValueFrom(
        this.http.post<AuthTokenModel>(environment.AUTH_SERVER_URL + '/api/auth/refresh/', {refresh_token: refresh}, {headers})
      );

      if (tokenDetails?.access_token) {
        this.persistAuthTokens(tokenDetails);
      }
      return tokenDetails;
    } catch (e) {
      // If the refresh fails the session cannot be restored
      this.handleExpiredSession();
      return undefined;
    } finally {
      // Always reset the refreshing flag
      this.isRefreshing = false;
    }
  }

  monitorRefreshToken(): void {
    this.clearRefreshTimeout();

    if (!this.alreadyLoggedIn() || !this.storageService.get('refreshToken')) {
      return;
    }

    const nowSeconds = Math.floor(Date.now() / 1000);
    const accessExpiry: number = this.storageService.get('expiry');
    const refreshExpiry: number = this.storageService.get('refreshExpiry');

    // Refresh token is already expired → the session can no longer be restored
    if (refreshExpiry <= nowSeconds) {
      this.handleExpiredSession();
      return;
    }

    // Access token expired, or expiring within the buffer window → refresh now
    if (accessExpiry - nowSeconds <= this.ACCESS_REFRESH_BUFFER_SECONDS) {
      if (!this.isRefreshing) {
        this.refreshToken();
      }
      return;
    }

    // Otherwise schedule the next check for the sooner of the two expiries
    const secondsUntilRefresh = accessExpiry - nowSeconds - this.ACCESS_REFRESH_BUFFER_SECONDS;
    const secondsUntilRefreshExpiry = refreshExpiry - nowSeconds;
    this.scheduleRefreshCheck(Math.min(secondsUntilRefresh, secondsUntilRefreshExpiry));
  }

  async logout(): Promise<void> {
    const accessToken = this.storageService.get('currentClient');

    // Clear the refresh token timeout
    this.clearRefreshTimeout();

    if (!accessToken) {
      this.clearStore();
      await this.router.navigate(['/login']);
      return;
    }

    const body = {access_token: accessToken};

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      Accept: 'application/json',
    });

    try {
      await firstValueFrom(
        this.http.post(environment.AUTH_SERVER_URL + '/api/auth/logout/', body, {headers})
      );

      this.notificationService.successSnackbar('You are signed out.');
    } catch (e: any) {
      LoggingService.error('Logout error:', e);
      this.notificationService.errorSnackbar(e?.error?.error_description || 'Sign-out could not reach the server. This device is signed out.');
    } finally {
      this.clearStore();
      this.clearUser();
      await this.router.navigate(['/login']);
    }
  }

  async resetPassword(formData: any): Promise<ResponseObject> {
    try {
      const response: any = await this.apollo.mutate({
        mutation: fromAuthUserGql.RESET_PASSWORD,
        variables: {
          input: formData
        },
      });
      const result: BaseResponse<any> = response?.data?.activateOrResetPasswordMutation;
      return result?.response;
    } catch (e) {
      this.notificationService.errorSnackbar('An error occured please try again later');
      return null;
    }
  }

  async changePassword(formData: any): Promise<ResponseObject> {
    try {
      const response: any = await this.apollo.mutate({
        mutation: fromAuthUserGql.CHANGE_PASSWORD_MUTATION,
        variables: {
          input: formData
        },
      });
      const result: BaseResponse<any> = response?.data?.changePasswordMutation;
      return result?.response;
    } catch (e) {
      this.notificationService.errorSnackbar('An error occured please try again later');
      return null;
    }
  }

  async activateOrDeactivateSystemUser(formData: any): Promise<ResponseObject> {
    try {
      const response: any = await this.apollo.mutate({
        mutation: fromAuthUserGql.ACTIVATE_OR_DEACTIVATE_SYSTEM_USER,
        variables: {
          input: formData
        },
      });
      const result: BaseResponse<any> = response?.data?.activateOrDeactivateSystemUserMutation;
      return result?.response;
    } catch (e) {
      this.notificationService.errorSnackbar('An error occured please try again later');
      return null;
    }
  }

  async forgotPassword(formData: any): Promise<any> {
    try {
      const response: any = await this.apollo.mutate({
        mutation: FORGOT_PASSWORD_MUTATION,
        variables: {
          email: formData.email,
        },
      });
      const result: BaseResponse<any> = response?.data?.forgetPassword;
      if (result?.response?.status) {
        this.notificationService.successSnackbar(
          'Token has been sent to your email!'
        );
      } else {
        throw Error(result?.response?.message);
      }
    } catch (e) {
      this.notificationService.errorSnackbar(
        'An error occured please try again later'
      );
      this.notificationService.errorSnackbar('An error occured: ' + e.message);
    }
  }

  alreadyLoggedIn(): boolean {
    return !!this.storageService.get('currentClient');
  }

  clearStore() {
    // Clear refresh timer and reset the refreshing flag
    this.clearRefreshTimeout();
    this.isRefreshing = false;

    this.store.dispatch(AuthUserActions.logout());
    this.storageService.clear();
    localStorage.clear();
    window.sessionStorage.clear();
    sessionStorage.clear();
    this.permissionsService.flushPermissions();
    this.clearUser();
  }

  collectFailedRequest(err: any): void {
    let errorCode = err.status;
    let errorDescription = err.reason;
    let message = err?.reason !== null ? err?.reason : err?.message;

    if (errorCode === 401) {
      this.clearStore();
      this.router.navigateByUrl('/login').then();

      if (errorDescription === null) {
        message =
          'Your account has no access to eAttendance. Ask your System Administrator to assign a role.';
      }
    }
    if (errorCode === 404) {
      message = 'Service Temporarily Unavailable';
    }
    if (errorCode === 500) {
      message = null;
      LoggingService.error('Something went wrong in server side.');
      this.storageService.clear();
    }
    if (errorCode === 504) {
      message = 'Service Temporarily Unavailable';
    }

    if (message !== null) {
      // this.notificationService.errorMessage(message)
    }
  }

  setUser(user: AuthUserProfile) {
    this.storageService.set('userProfile', user);
    this.userSubject.next(user);
    this.isLoggedInSubject.next(true);
  }

  clearUser() {
    this.userSubject.next(null);
    this.isLoggedInSubject.next(false);
  }

  private scheduleRefreshCheck(secondsUntilNextAction: number): void {
    const refreshTimeMs = Math.max(0, secondsUntilNextAction) * 1000;
    const delay = refreshTimeMs > this.MAX_TIMEOUT_MS ? this.RECHECK_INTERVAL_MS : refreshTimeMs;

    this.refreshTokenTimeout = setTimeout(() => {
      this.refreshTokenTimeout = null;
      if (this.alreadyLoggedIn() && !this.isRefreshing) {
        this.monitorRefreshToken();
      }
    }, delay);
  }

  private handleExpiredSession(): void {
    this.notificationService.errorSnackbar('Your session has ended. Sign in again to continue.');
    this.clearStore();
    this.router.navigate(['/login']);
  }

  private clearRefreshTimeout(): void {
    if (this.refreshTokenTimeout) {
      clearTimeout(this.refreshTokenTimeout);
      this.refreshTokenTimeout = null;
    }
  }
}