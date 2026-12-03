import {DatePipe} from '@angular/common';
import {CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition} from '@angular/cdk/overlay';
import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {MatIconButton} from '@angular/material/button';
import {MatIcon} from '@angular/material/icon';
import {MatTooltip} from '@angular/material/tooltip';
import {Router, RouterLink} from '@angular/router';
import {InboxItem, NotificationInboxService} from '../../../services/notification-inbox.service';

@Component({
  selector: 'pcw-notification-bell',
  standalone: true,
  imports: [DatePipe, RouterLink, CdkConnectedOverlay, CdkOverlayOrigin, MatIconButton, MatIcon, MatTooltip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notification-bell.component.html',
  styleUrl: './notification-bell.component.scss',
})
export class NotificationBellComponent {
  protected readonly inbox = inject(NotificationInboxService);
  private readonly router = inject(Router);
  protected readonly open = signal(false);
  /** Below the bell, right-aligned; flips above when there is no room. */
  protected readonly positions: ConnectedPosition[] = [
    {originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 8},
    {originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -8},
  ];
  protected readonly label = computed(() => {
    const count = this.inbox.unread();
    return count ? `Notifications, ${count} unread` : 'Notifications';
  });

  constructor() { this.inbox.start(); }

  protected toggle(): void {
    this.open.update(value => !value);
    if (this.open()) void this.inbox.loadLatest();
  }

  protected openItem(item: InboxItem): void {
    void this.inbox.markRead(item);
    // Deep links from the backend are app-relative routes; anything else stays put.
    if (item.url?.startsWith('/')) { this.open.set(false); void this.router.navigateByUrl(item.url); }
  }

  /** Escape or a click outside closes the panel; the overlay returns nothing to focus, so the bell takes it back. */
  protected close(origin?: CdkOverlayOrigin): void {
    this.open.set(false);
    (origin?.elementRef.nativeElement as HTMLElement | undefined)?.focus();
  }

  /** A click on the bell itself is its own toggle, not an outside click. */
  protected outsideClick(event: MouseEvent, origin: CdkOverlayOrigin): void {
    if (!(origin.elementRef.nativeElement as HTMLElement).contains(event.target as Node)) this.close();
  }
}
