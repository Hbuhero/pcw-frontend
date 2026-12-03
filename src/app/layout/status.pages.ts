import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {Router} from '@angular/router';
import {NoDataComponent} from '../shared/ui';

/** Unknown address. */
@Component({
  selector: 'ea-not-found-page',
  standalone: true,
  imports: [NoDataComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ea-no-data icon="search" kicker="NOT FOUND" title="There is no page at this address"
                body="The link may be out of date. Your modules live under the app root."
                actionLabel="Open your desk" (action)="home()"/>
  `,
  styles: [`
    :host { display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 24px; background: var(--page); }
    ea-no-data { width: 560px; max-width: 100%; }
  `],
})
export class NotFoundPage {
  private readonly router = inject(Router);

  protected home(): void {
    void this.router.navigateByUrl('/');
  }
}
/** A signed-in person opened a page their roles don't allow (permissionGuard). Shown inside the shell. */
@Component({
  selector: 'pcw-not-allowed-page',
  standalone: true,
  imports: [NoDataComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ea-no-data icon="lock" kicker="NOT ALLOWED" title="You don't have access to this page"
                body="Your roles don't include it. If you need it for your work, ask an administrator to add the permission."
                actionLabel="Go to the dashboard" (action)="home()"/>
  `,
  styles: [`:host { display:flex; justify-content:center; padding:48px 0; } ea-no-data { width:560px; max-width:100%; }`],
})
export class NotAllowedPage {
  private readonly router = inject(Router);

  protected home(): void { void this.router.navigateByUrl('/dashboard'); }
}
