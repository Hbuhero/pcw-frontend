import {LoggingService} from './logging.service';
import {Injectable} from '@angular/core';
import {StorageService} from './storage.service';
import * as fromAuthUserGql from '../store/entities/uaa/auth-user.graphql';
import { NgxPermissionsService } from 'ngx-permissions';
import { AuthService } from './auth.service';
import { GraphqlService } from './graphql.service';
import { InactivityTimerService } from './inactivity-timer.service';
import { AuthUserProfile } from '../store/entities/uaa/auth-user.model';
import { getAllPermissionCodes } from '../shared/helpers/permissions.helper';
import {
  GET_ALL_IN_APP_NOTIFICATION_SUMMARY,
  MARK_AS_READ_NOTIFICATION,
} from '../store/entities/notifications/notification.graphql';
import {NotificationSummary} from '../store/entities/notifications/notification.model';
import {BehaviorSubject} from 'rxjs';
import {Apollo} from 'apollo-angular';

@Injectable({
  providedIn: 'root',
})
export class UserManagementService {
  private summarySubject = new BehaviorSubject<NotificationSummary>({
    totalUnread: 0,
    totalRead: 0,
  });
  summary$ = this.summarySubject.asObservable();

  constructor(
    private storageService: StorageService,
    private graphqlService: GraphqlService,
    private permissionsService: NgxPermissionsService,
    private authService: AuthService,
    private apollo: Apollo,
    private inactivityTimerService: InactivityTimerService,
  ) {
  }

  async authRole() {
    if (this.authService.alreadyLoggedIn()) {
      // start session timeout from here
      this.inactivityTimerService.startTimer();
      await this.getUserProfileAndRoles();
    }
  }

  private applyPermissions(authUser: AuthUserProfile | null): void {
    if (!authUser) return;

    const permissions: string[] = getAllPermissionCodes(authUser);
    permissions.push('NO_PERMISSION');
    this.permissionsService.loadPermissions(permissions);
  }

  async getUserProfileAndRoles(): Promise<any | null> {
    try {
      const response: any = await this.graphqlService.query({
        query: fromAuthUserGql.GET_USER_PROFILE_AND_ROLES,
      });

      const result = response?.data?.me;
      LoggingService.log(result);
      if (result?.response?.status && result?.data) {
        const authUser: AuthUserProfile = result?.data;

        this.storageService.set('userProfile', authUser);
        this.storageService.set('userType', authUser?.userType);
        this.authService.setUser(authUser);

        this.applyPermissions(authUser);
        this.authService.monitorRefreshToken();
        return authUser;
      } else {
        // LoggingService.warn('Profile fetch failed:', result?.response?.message);
        return null;
      }
    } catch (e) {
      LoggingService.error('Error fetching profile:', e);
      return null;
    }
  }

  async refreshNotificationSummary() {
    try {
      const response: any = await this.graphqlService.query({
        query: GET_ALL_IN_APP_NOTIFICATION_SUMMARY,
      });
      const result = response?.data?.getNotificationSummary;
      if (result?.response?.status && result?.data) {
        this.summarySubject.next(result.data);
      }
    } catch (e) {
      LoggingService.error('Error fetching statistics:', e);
    }
  }

  markAsRead(uuids: string | string[]) {

    const idList = Array.isArray(uuids) ? uuids : [uuids];

    this.apollo
      .mutate({
        mutation: MARK_AS_READ_NOTIFICATION,
        variables: {
          input: {uniqueIds: idList},
        },
      })
      .subscribe({
        next: () => {

          this.refreshNotificationSummary();
        },
        error: (err) =>
          LoggingService.error('Error marking notification as read', err),
      });
  }
}
