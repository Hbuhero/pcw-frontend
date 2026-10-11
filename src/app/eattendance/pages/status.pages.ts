import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {Router} from '@angular/router';
import {NoDataComponent} from '../../shared/ui';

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