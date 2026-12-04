import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {Router} from '@angular/router';
import {MatButton} from '@angular/material/button';
import {MatIcon} from '@angular/material/icon';
import {MatSlideToggle} from '@angular/material/slide-toggle';
import {GraphqlService} from '../../../services/graphql.service';
import {InboxItem, NotificationInboxService} from '../../../services/notification-inbox.service';
import {dateTime, relativeTime} from '../../../shared/helpers/format';
import {MY_NOTIFICATIONS} from '../../../store/entities/notification/notification.graphql';
import {firstResult} from '../../../store/base.entity';

const PAGE_SIZE = 20;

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
  private readonly graphqlService = inject(GraphqlService);
  private readonly router = inject(Router);
  protected readonly inbox = inject(NotificationInboxService);
  protected readonly unreadOnly = signal(false);
  protected readonly rows = signal<InboxItem[]>([]);
  protected readonly page = signal(1);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly dateTime = dateTime; protected readonly relativeTime = relativeTime;

  constructor() { void this.load(); }

  protected pages(): number { return Math.max(1, Math.ceil(this.total() / PAGE_SIZE)); }

  protected setUnreadOnly(value: boolean): void { this.unreadOnly.set(value); this.setPage(1); }

  protected setPage(page: number): void { this.page.set(page); void this.load(); }

  /** One page of the feed, newest first. */
  protected async load(): Promise<void> {
    this.loading.set(true);
    try {
      const response: any = await this.graphqlService.query({
        query: MY_NOTIFICATIONS,
        variables: {
          searchDto: {pageableParam: {pageNumber: this.page(), itemsPerPage: PAGE_SIZE, sortBy: 'createdAt', sortDirection: 'DESC'}},
          unreadOnly: this.unreadOnly(),
        },
      });
      const result = firstResult<InboxItem[]>(response?.data);
      if (!result?.status) { this.error.set(result?.message ?? 'Notifications could not be loaded.'); return; }
      this.error.set(null);
      this.rows.set(result.content ?? []);
      this.total.set(result.page?.totalElements ?? 0);
    } finally { this.loading.set(false); }
  }

  protected async open(item: InboxItem): Promise<void> {
    if (!item.isRead) { await this.inbox.markRead(item); void this.load(); }
    if (item.url?.startsWith('/')) void this.router.navigateByUrl(item.url);
  }

  protected async markAll(): Promise<void> { await this.inbox.markAllRead(); void this.load(); }
}
