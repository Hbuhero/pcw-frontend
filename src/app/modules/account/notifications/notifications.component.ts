import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {Router} from '@angular/router';
import {MatButton} from '@angular/material/button';
import {MatIcon} from '@angular/material/icon';
import {MatSlideToggle} from '@angular/material/slide-toggle';
import {ApiService} from '../../../services/api.service';
import {InboxItem, NotificationInboxService} from '../../../services/notification-inbox.service';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {dateTime, relativeTime} from '../../../shared/helpers/format';
import {MY_NOTIFICATIONS} from '../../../store/entities/notification/notification.graphql';

/** Every in-app notification (backend deep link /admin/notifications); the header bell shows the latest few. */
@Component({
  selector: 'pcw-notifications-page',
  standalone: true,
  imports: [MatButton, MatIcon, MatSlideToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.scss',
})
export class NotificationsComponent {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  protected readonly inbox = inject(NotificationInboxService);
  protected readonly unreadOnly = signal(false);
  protected readonly list = pagedList(request => this.api.page<InboxItem>(MY_NOTIFICATIONS, request, {unreadOnly: this.unreadOnly()}), {size: 20});
  protected readonly dateTime = dateTime; protected readonly relativeTime = relativeTime;

  protected pages(): number { return Math.max(1, Math.ceil(this.list.total() / this.list.size())); }

  protected setUnreadOnly(value: boolean): void { this.unreadOnly.set(value); void this.list.refresh(); }

  protected async open(item: InboxItem): Promise<void> {
    if (!item.isRead) { await this.inbox.markRead(item); void this.list.reload(); }
    if (item.url?.startsWith('/')) void this.router.navigateByUrl(item.url);
  }

  protected async markAll(): Promise<void> { await this.inbox.markAllRead(); void this.list.reload(); }
}
