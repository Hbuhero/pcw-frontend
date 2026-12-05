import {ChangeDetectionStrategy, Component, inject, input} from '@angular/core';
import {Location} from '@angular/common';
import {Params, Router, RouterLink} from '@angular/router';
import {MatAnchor, MatButton} from '@angular/material/button';
import {MatIcon} from '@angular/material/icon';

/**
 * The one back control on detail pages: an arrow and "Back".
 *
 * With `link` it is a real link (middle-click, open in new tab, and `queryParams` can restore the list's filters).
 * Without it, it steps back through history; when there is no in-app history (the page was opened from a
 * bookmark or a shared URL) it goes to `fallback` instead of leaving the app.
 */
@Component({
  selector: 'app-back-button',
  standalone: true,
  imports: [MatAnchor, MatButton, MatIcon, RouterLink],
  template: `
    @if (link()) {
      <a mat-button class="back-button" [routerLink]="link()" [queryParams]="queryParams()"><mat-icon svgIcon="arrowLeft"/>Back</a>
    } @else {
      <button mat-button type="button" class="back-button" (click)="back()"><mat-icon svgIcon="arrowLeft"/>Back</button>
    }
  `,
  styleUrl: './back-button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BackButtonComponent {
  readonly link = input<string | unknown[] | null>(null);
  readonly queryParams = input<Params | null>(null);
  readonly fallback = input('/');

  private readonly location = inject(Location);
  private readonly router = inject(Router);

  back(): void {
    if (this.router.lastSuccessfulNavigation?.previousNavigation) {
      this.location.back();
    } else {
      void this.router.navigateByUrl(this.fallback());
    }
  }
}
