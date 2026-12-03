import {LoggingService} from './logging.service';
import {environment} from '../../environments/environment';
import {Injectable, inject} from '@angular/core';
import {HttpClient, HttpHeaders, HttpParams} from '@angular/common/http';
import {firstValueFrom} from 'rxjs';
import {NotificationService} from './notification.service';
import {AuthTokenModel} from '../common/interfaces/global-interfaces';
import {StorageService} from './storage.service';
import {Router} from '@angular/router';
import {Store} from '@ngrx/store';
import {sessionEnded} from '../store/session.actions';

/**
 * The OAuth2 token lifecycle: sign in, keep the access token fresh, sign out. Who the person is
 * and what they may do comes from `meQuery` (AccessService), not from here.
 */
@Injectable({providedIn: 'root'})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly storageService = inject(StorageService);
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly store = inject(Store);

  private refreshTokenTimeout: ReturnType<typeof setTimeout> | null = null;
  private isRefreshing = false;

  // Maximum setTimeout delay (~24.8 days in milliseconds)
  private readonly MAX_TIMEOUT_MS = 2147483647;
  // Recheck token status every 24 hours when the expiry is far away
  private readonly RECHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;
  // Refresh the access token 60 seconds before it expires
  private readonly ACCESS_REFRESH_BUFFER_SECONDS = 60;

  constructor() {
    if (this.alreadyLoggedIn()) this.monitorRefreshToken();
  }

  async login(formData: {username: string; password: string; otp?: string}): Promise<AuthTokenModel> {
    let body = new HttpParams()
      .set('grant_type', 'password')
      .set('username', formData.username)
      .set('password', formData.password)
      .set('client_id', environment.OAUTH_CLIENT_ID);
    if (formData.otp) body = body.set('otp', formData.otp);
    try {
      const tokenDetails = await firstValueFrom(
        this.http.post<AuthTokenModel>(environment.AUTH_SERVER_URL + '/oauth2/access_token', body.toString(), {headers: FORM_HEADERS})
      );
      if (tokenDetails?.access_token) this.persistAuthTokens(tokenDetails);
      return tokenDetails;
    } catch (e) {
      LoggingService.error('Login error:', e);
      throw e;
    }
  }

  /** Single place that stores the tokens, their expiry and schedules the automatic refresh. */
  persistAuthTokens(details: AuthTokenModel): void {
    this.storageService.set('currentClient', details.access_token);
    const nowSeconds = Math.floor(Date.now() / 1000);
    const expiry = details.access_expires_at ?? nowSeconds + (details.expires_in ?? 3600);
    const refreshToken = details.refresh_token ?? this.storageService.get('refreshToken');
    this.storageService.set('refreshToken', refreshToken);
    this.storageService.set('expiry', expiry);
    this.storageService.remove('refreshExpiry');
    if (details.user?.user_type) this.storageService.set('userType', details.user.user_type);
    this.monitorRefreshToken();
  }

  async refreshToken(): Promise<AuthTokenModel | undefined> {
    const token = this.storageService.get('currentClient');
    const refresh = this.storageService.get('refreshToken');
    if (!token || !refresh || this.isRefreshing) return undefined;
    this.isRefreshing = true;
    const body = new HttpParams()
      .set('grant_type', 'refresh_token')
      .set('refresh_token', refresh)
      .set('client_id', environment.OAUTH_CLIENT_ID);
    try {
      const tokenDetails = await firstValueFrom(
        this.http.post<AuthTokenModel>(environment.AUTH_SERVER_URL + '/oauth2/access_token', body.toString(), {headers: FORM_HEADERS})
      );
      if (tokenDetails?.access_token) this.persistAuthTokens(tokenDetails);
      return tokenDetails;
    } catch {
      // If the refresh fails the session cannot be restored.
      this.handleExpiredSession();
      return undefined;
    } finally {
      this.isRefreshing = false;
    }
  }

  monitorRefreshToken(): void {
    this.clearRefreshTimeout();
    if (!this.alreadyLoggedIn() || !this.storageService.get('refreshToken')) return;
    const nowSeconds = Math.floor(Date.now() / 1000);
    const accessExpiry: number = this.storageService.get('expiry');
    // Access token expired, or expiring within the buffer window: refresh now.
    if (!accessExpiry || accessExpiry - nowSeconds <= this.ACCESS_REFRESH_BUFFER_SECONDS) {
      if (!this.isRefreshing) void this.refreshToken();
      return;
    }
    this.scheduleRefreshCheck(accessExpiry - nowSeconds - this.ACCESS_REFRESH_BUFFER_SECONDS);
  }

  async logout(): Promise<void> {
    const accessToken = this.storageService.get('currentClient');
    this.clearRefreshTimeout();
    if (!accessToken) {
      this.clearStore();
      await this.router.navigate(['/login']);
      return;
    }
    const body = new HttpParams().set('token', accessToken).set('client_id', environment.OAUTH_CLIENT_ID);
    try {
      await firstValueFrom(this.http.post(environment.AUTH_SERVER_URL + '/oauth2/revoke_token', body.toString(), {headers: FORM_HEADERS}));
      this.notificationService.successSnackbar('You are signed out.');
    } catch (e: any) {
      LoggingService.error('Logout error:', e);
      this.notificationService.errorSnackbar(e?.error?.error_description || 'Sign-out could not reach the server. This device is signed out.');
    } finally {
      this.clearStore();
      await this.router.navigate(['/login']);
    }
  }

  alreadyLoggedIn(): boolean {
    return !!this.storageService.get('currentClient');
  }

  /** Forget the session on this device: tokens, cached state, every feature store. */
  clearStore(): void {
    this.clearRefreshTimeout();
    this.isRefreshing = false;
    this.store.dispatch(sessionEnded());
    // Keep device preferences (theme, language) that are not about the person.
    const keep = ['pcw-theme', 'lang'].map(key => [key, localStorage.getItem(key)] as const);
    this.storageService.clear();
    localStorage.clear();
    sessionStorage.clear();
    keep.forEach(([key, value]) => { if (value !== null) localStorage.setItem(key, value); });
  }

  private scheduleRefreshCheck(secondsUntilNextAction: number): void {
    const refreshTimeMs = Math.max(0, secondsUntilNextAction) * 1000;
    const delay = refreshTimeMs > this.MAX_TIMEOUT_MS ? this.RECHECK_INTERVAL_MS : refreshTimeMs;
    this.refreshTokenTimeout = setTimeout(() => {
      this.refreshTokenTimeout = null;
      if (this.alreadyLoggedIn() && !this.isRefreshing) this.monitorRefreshToken();
    }, delay);
  }

  private handleExpiredSession(): void {
    this.notificationService.errorSnackbar('Your session has ended. Sign in again to continue.');
    this.clearStore();
    void this.router.navigate(['/login']);
  }

  private clearRefreshTimeout(): void {
    if (this.refreshTokenTimeout) {
      clearTimeout(this.refreshTokenTimeout);
      this.refreshTokenTimeout = null;
    }
  }
}

const FORM_HEADERS = new HttpHeaders({'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json'});
