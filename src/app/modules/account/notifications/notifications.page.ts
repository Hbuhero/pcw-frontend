import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {Router} from '@angular/router';
import {ButtonComponent, CheckboxComponent} from '../../../shared/ui';
import {FormsModule} from '@angular/forms';
import {ApiService} from '../../../services/api.service';
import {InboxItem, NotificationInboxService} from '../../../services/notification-inbox.service';
import {ADMIN_STYLES} from '../../../shared/components/admin/admin.styles';
import {pagedList} from '../../../shared/components/admin/paged-list';
import {dateTime, relativeTime} from '../../../shared/helpers/format';
import {MY_NOTIFICATIONS} from '../../../store/entities/notification/notification.graphql';

/** Every in-app notification (backend deep link /admin/notifications); the header bell shows the latest few. */
@Component({
  selector: 'pcw-notifications-page',
  standalone: true,
  imports: [FormsModule, ButtonComponent, CheckboxComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card stack">
      <div class="toolbar">
        <ea-checkbox class="grow" label="Unread only" [ngModel]="unreadOnly()" (ngModelChange)="setUnreadOnly($event)"/>
        <ea-button variant="secondary" size="md" icon="check" [disabled]="inbox.unread() === 0" (pressed)="markAll()">Mark all as read</ea-button>
      </div>
      @if (list.error()) {
        <p class="server-error" role="alert">{{ list.error() }} <button type="button" class="link" (click)="list.reload()">Retry</button></p>
      } @else if (!list.loading() && !list.rows().length) {
        <p class="muted empty">{{ unreadOnly() ? 'You have read everything.' : 'You have no notifications.' }}</p>
      } @else {
        <ul class="feed" [attr.aria-busy]="list.loading()">
          @for (item of list.rows(); track item.uid) {
            <li>
              <button type="button" class="item" [class.unread]="!item.isRead" (click)="open(item)">
                <span class="dot" aria-hidden="true"></span>
                <span class="copy">
                  <strong>{{ item.title || item.categoryName || 'Notification' }}</strong>
                  <span class="message">{{ item.message }}</span>
                </span>
                <time [attr.datetime]="item.createdAt" [title]="dateTime(item.createdAt)">{{ relativeTime(item.createdAt) }}</time>
                @if (!item.isRead) { <span class="sr-only">Unread</span> }
              </button>
            </li>
          }
        </ul>
        @if (list.total() > list.rows().length || list.page() > 1) {
          <div class="actions pager">
            <ea-button variant="ghost" size="md" [disabled]="list.page() <= 1" (pressed)="list.setPage(list.page() - 1)">Newer</ea-button>
            <span class="muted small">Page {{ list.page() }} of {{ pages() }}</span>
            <ea-button variant="ghost" size="md" [disabled]="list.page() >= pages()" (pressed)="list.setPage(list.page() + 1)">Older</ea-button>
          </div>
        }
      }
    </section>
  `,
  styles: [ADMIN_STYLES, `
    .feed { list-style:none; margin:0; padding:0; border:1px solid var(--color-border); border-radius:8px; overflow:hidden; }
    .feed li + li { border-top:1px solid var(--color-border); }
    .item { display:grid; grid-template-columns:10px minmax(0,1fr) auto; gap:12px; align-items:start; width:100%; padding:14px 16px; border:0; background:transparent; color:var(--color-text); text-align:left; font:inherit; cursor:pointer; }
    .item:hover { background:var(--color-surface-subtle); } .item:focus-visible { outline:none; box-shadow:inset var(--ring-focus); }
    .dot { width:8px; height:8px; margin-top:7px; border-radius:50%; background:transparent; } .unread .dot { background:var(--color-accent-ink); }
    .copy { display:grid; gap:4px; min-width:0; } .unread strong { font-weight:700; } strong { font-weight:500; }
    .message { color:var(--color-text-secondary); font-size:14px; line-height:20px; overflow-wrap:anywhere; }
    time { color:var(--color-text-secondary); font-size:12px; white-space:nowrap; }
    .empty { padding:32px 0; text-align:center; } .pager { justify-content:center; align-items:center; }
    .link { border:0; background:none; color:var(--color-accent-ink); cursor:pointer; padding:0; font:inherit; text-decoration:underline; }
    .sr-only { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); }
  `],
})
export class NotificationsPage {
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
