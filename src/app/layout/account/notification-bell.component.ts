import {DatePipe} from '@angular/common';
import {ChangeDetectionStrategy, Component, ElementRef, HostListener, computed, inject, signal} from '@angular/core';
import {Router, RouterLink} from '@angular/router';
import {IconComponent} from '../../shared/ui';
import {InboxItem, NotificationInboxService} from '../../services/notification-inbox.service';

@Component({
  selector: 'pcw-notification-bell',
  standalone: true,
  imports: [DatePipe, IconComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="trigger" [attr.aria-label]="label()" [attr.title]="label()"
            [attr.aria-expanded]="open()" aria-controls="notification-panel" aria-haspopup="true" (click)="toggle()">
      <ea-icon name="bell" [size]="20" color="var(--color-text)"/>
      @if (inbox.unread() > 0) { <span class="badge" aria-hidden="true">{{ inbox.unread() > 99 ? '99+' : inbox.unread() }}</span> }
    </button>
    @if (open()) {
      <section id="notification-panel" class="panel" aria-label="Notifications">
        <header>
          <h2>Notifications</h2>
          @if (inbox.unread() > 0) { <button type="button" class="link" (click)="inbox.markAllRead()">Mark all as read</button> }
        </header>
        <div class="list" [attr.aria-busy]="inbox.loading()">
          @if (inbox.loading() && !inbox.items().length) {
            <p class="state">Loading…</p>
          } @else if (inbox.error()) {
            <p class="state error" role="alert">{{ inbox.error() }} <button type="button" class="link" (click)="inbox.loadLatest()">Retry</button></p>
          } @else if (!inbox.items().length) {
            <p class="state">You have no notifications.</p>
          } @else {
            <ul>
              @for (item of inbox.items(); track item.uid) {
                <li>
                  <button type="button" class="item" [class.unread]="!item.isRead" (click)="openItem(item)">
                    <span class="dot" aria-hidden="true"></span>
                    <span class="copy">
                      <strong>{{ item.title || item.subject || item.categoryName || 'Notification' }}</strong>
                      <span class="message">{{ item.message }}</span>
                      <time [attr.datetime]="item.createdAt">{{ item.createdAt | date:'d MMM, HH:mm' }}</time>
                    </span>
                    @if (!item.isRead) { <span class="sr-only">Unread</span> }
                  </button>
                </li>
              }
            </ul>
          }
        </div>
        <footer><a routerLink="/admin/notifications" (click)="open.set(false)">View all notifications</a></footer>
      </section>
    }
  `,
  styles: [`
    :host { position:relative; display:inline-flex; }
    .trigger { position:relative; display:grid; place-items:center; width:44px; height:44px; padding:0; border:0; border-radius:8px; background:transparent; cursor:pointer; }
    .trigger:hover { background:var(--color-surface-subtle); } .trigger:focus-visible { outline:none; box-shadow:var(--ring-focus); }
    .badge { position:absolute; top:6px; right:4px; min-width:18px; height:18px; padding:0 5px; border-radius:9px; background:var(--color-danger);
      color:var(--color-surface); font:600 11px/18px var(--font); text-align:center; box-shadow:0 0 0 2px var(--color-surface); }
    .panel { position:absolute; top:calc(100% + 8px); right:0; width:360px; max-width:calc(100vw - 32px); border:1px solid var(--color-border);
      border-radius:12px; background:var(--color-surface); box-shadow:var(--shadow-popover); z-index:30; overflow:hidden; }
    footer { padding:10px 16px; border-top:1px solid var(--color-border); text-align:center; }
    footer a { color:var(--color-accent-ink); font-size:14px; font-weight:500; text-decoration:none; }
    footer a:hover { text-decoration:underline; } footer a:focus-visible { outline:none; box-shadow:var(--ring-focus); border-radius:4px; }
    header { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:14px 16px; border-bottom:1px solid var(--color-border); }
    h2 { margin:0; font-size:16px; font-weight:600; }
    .link { border:0; background:none; padding:4px; color:var(--color-accent-ink); font:500 13px var(--font); cursor:pointer; }
    .list { max-height:min(420px, 70vh); overflow-y:auto; } ul { margin:0; padding:0; list-style:none; }
    .state { margin:0; padding:24px 16px; text-align:center; color:var(--color-text-secondary); font-size:14px; } .state.error { color:var(--color-danger); }
    .item { display:flex; gap:10px; width:100%; padding:12px 16px; border:0; border-bottom:1px solid var(--color-border); background:transparent;
      color:var(--color-text); text-align:left; font:inherit; cursor:pointer; }
    .item:hover { background:var(--color-surface-subtle); } .item:focus-visible { outline:none; box-shadow:inset var(--ring-focus); }
    .dot { flex-shrink:0; width:8px; height:8px; margin-top:7px; border-radius:50%; background:transparent; }
    .item.unread .dot { background:var(--color-accent-ink); } .item.unread strong { font-weight:600; }
    .copy { display:grid; gap:2px; min-width:0; } strong { font-size:14px; font-weight:500; }
    .message { font-size:13px; color:var(--color-text-secondary); display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
    time { font-size:12px; color:var(--color-text-muted); }
    .sr-only { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); }
  `],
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
