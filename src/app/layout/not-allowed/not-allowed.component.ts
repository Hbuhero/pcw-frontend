import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {Router} from '@angular/router';
import {NoDataComponent} from '../../shared/components/no-data/no-data.component';

/** A signed-in person opened a page their roles don't allow (permissionGuard). Shown inside the shell. */
@Component({
  selector: 'pcw-not-allowed-page',
  standalone: true,
  imports: [NoDataComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './not-allowed.component.html',
  styleUrl: './not-allowed.component.scss',
})
export class NotAllowedComponent {
  private readonly router = inject(Router);

  protected home(): void { void this.router.navigateByUrl('/dashboard'); }
}
