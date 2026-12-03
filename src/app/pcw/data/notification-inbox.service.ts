import {DOCUMENT} from '@angular/common';
import {DestroyRef, Injectable, inject, signal} from '@angular/core';
import {Apollo} from 'apollo-angular';
import gql from 'graphql-tag';
import {firstValueFrom} from 'rxjs';

export interface InboxItem {
  uid: string; title: string; subject: string; message: string; url: string;
  categoryName: string | null; isRead: boolean; createdAt: string;
}

const UNREAD = gql`query PcwUnreadCount { getMyUnreadNotificationCount { status data { unread } } }`;

const INBOX = gql`query PcwInbox($searchDto: SearchDataDto!) {
  getMyInAppNotificationsPageable(searchDto: $searchDto) {
    status message
    content { uid title subject message url categoryName isRead createdAt }
  }
}`;

const MARK_READ = gql`mutation PcwMarkRead($uid: UUID, $readAll: Boolean) {
  markInAppNotificationRead(uid: $uid, readAll: $readAll) { status message }
}`;

const POLL_MS = 60_000;

/**
 * In-app notifications for the header bell. The backend has no subscription for these, so the
 * unread count is polled, but only while the tab is visible, and refreshed when the person
 * comes back to it, so a background tab makes no requests.
 */
@Injectable({providedIn: 'root'})
export class NotificationInboxService {
  private readonly apollo = inject(Apollo);
  private readonly document = inject(DOCUMENT);
  readonly unread = signal(0);
  readonly items = signal<InboxItem[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  private timer: ReturnType<typeof setInterval> | null = null;
  private started = false;

  constructor() {
    const onVisibility = () => this.document.visibilityState === 'visible' ? this.resume() : this.pause();
    this.document.addEventListener('visibilitychange', onVisibility);
    inject(DestroyRef).onDestroy(() => { this.document.removeEventListener('visibilitychange', onVisibility); this.pause(); });
  }

  start(): void {
    if (this.started) return;
    this.started = true;
    if (this.document.visibilityState === 'visible') this.resume();
  }

  stop(): void { this.started = false; this.pause(); this.unread.set(0); this.items.set([]); }

  async refreshCount(): Promise<void> {
    try {
      const response = await firstValueFrom(this.apollo.query<{getMyUnreadNotificationCount?: {data?: {unread?: number}}}>(
        {query: UNREAD, fetchPolicy: 'network-only', errorPolicy: 'all'}));
      const unread = response.data?.getMyUnreadNotificationCount?.data?.unread;
      if (typeof unread === 'number') this.unread.set(unread);
    } catch { /* The badge keeps its last value; the next tick retries. */ }
  }

  async loadLatest(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const response = await firstValueFrom(this.apollo.query<{getMyInAppNotificationsPageable?: {status?: boolean; message?: string; content?: InboxItem[]}}>({
        query: INBOX, fetchPolicy: 'network-only', errorPolicy: 'all',
        variables: {searchDto: {pageableParam: {pageNumber: 1, itemsPerPage: 15, sortBy: 'createdAt', sortDirection: 'DESC'}}},
      }));
      const page = response.data?.getMyInAppNotificationsPageable;
      if (response.errors?.length || !page?.status) throw new Error(response.errors?.[0]?.message || page?.message);
      this.items.set(page.content ?? []);
    } catch (error) {
      this.error.set((error as Error)?.message || 'Notifications could not be loaded.');
    } finally { this.loading.set(false); }
    void this.refreshCount();
  }

  async markRead(item: InboxItem): Promise<void> {
    if (item.isRead) return;
    this.items.update(list => list.map(row => row.uid === item.uid ? {...row, isRead: true} : row));
    this.unread.update(count => Math.max(0, count - 1));
    await this.send({uid: item.uid});
  }

  async markAllRead(): Promise<void> {
    this.items.update(list => list.map(row => ({...row, isRead: true})));
    this.unread.set(0);
    await this.send({readAll: true});
  }

  private async send(variables: {uid?: string; readAll?: boolean}): Promise<void> {
    try { await firstValueFrom(this.apollo.mutate({mutation: MARK_READ, variables, errorPolicy: 'all'})); }
    finally { void this.refreshCount(); }
  }

  private resume(): void {
    if (!this.started || this.timer) return;
    void this.refreshCount();
    this.timer = setInterval(() => void this.refreshCount(), POLL_MS);
  }

  private pause(): void {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
  }
}
