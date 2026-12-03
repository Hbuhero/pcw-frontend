import {DatePipe} from '@angular/common';
import {ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, inject, signal} from '@angular/core';
import {Router, RouterLink} from '@angular/router';
import {IconComponent} from '../../../shared/ui';
import {InboxItem, NotificationInboxService} from '../../../services/notification-inbox.service';

@Component({
  selector: 'pcw-notification-bell',
  standalone: true,
  imports: [DatePipe, IconComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './notification-bell.component.html',
  styleUrl: './notification-bell.component.scss',
})
export class NotificationBellComponent {
  protected readonly inbox = inject(NotificationInboxService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly open = signal(false);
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

  @HostListener('document:keydown.escape') protected onEscape(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.host.nativeElement.querySelector<HTMLElement>('.trigger')?.focus();
  }

  @HostListener('document:click', ['$event']) protected onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) this.open.set(false);
  }
}
