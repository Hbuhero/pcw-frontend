import {Component, computed, inject, OnInit, signal} from '@angular/core';
import {MatDialogRef} from '@angular/material/dialog';
import {Router} from '@angular/router';
import {InboxItem, NotificationInboxService} from '../../../../../services/notification-inbox.service';

type FilterKey = 'all' | 'unread';

@Component({
  selector: 'app-notification-list',
  templateUrl: './notification-list.component.html',
  styleUrl: './notification-list.component.scss',
  standalone: false
})
export class NotificationListComponent implements OnInit {
  private readonly dialogRef = inject(MatDialogRef<NotificationListComponent>);
  private readonly router = inject(Router);
  protected readonly inAppNotificationService = inject(NotificationInboxService);

  readonly filter = signal<FilterKey>('all');
  readonly unreadCount = this.inAppNotificationService.unread;
  readonly visibleNotifications = computed(() => {
    const items = this.inAppNotificationService.items();
    return this.filter() === 'unread' ? items.filter((n) => !n?.isRead) : items;
  });

  expandedUid?: string;
  markingAll = false;

  ngOnInit() {
    void this.inAppNotificationService.loadLatest();
  }

  setFilter(filter: FilterKey) {
    this.filter.set(filter);
  }

  async toggleExpand(notification: InboxItem, event?: MouseEvent) {
    event?.stopPropagation();
    this.expandedUid = this.expandedUid === notification?.uid ? undefined : notification?.uid;
    if (this.expandedUid) {
      await this.inAppNotificationService.markRead(notification);
    }
  }

  /** Deep links from the backend are app-relative routes; anything else stays put. */
  open(notification: InboxItem, event: MouseEvent) {
    event.stopPropagation();
    void this.inAppNotificationService.markRead(notification);
    if (notification.url?.startsWith('/')) {
      this.dialogRef.close();
      void this.router.navigateByUrl(notification.url);
    }
  }

  viewAll() {
    this.dialogRef.close();
    void this.router.navigateByUrl('/admin/notifications');
  }

  async markAllAsRead() {
    this.markingAll = true;
    await this.inAppNotificationService.markAllRead();
    this.markingAll = false;
  }

  closeThisModal() {
    this.dialogRef.close();
  }
}
