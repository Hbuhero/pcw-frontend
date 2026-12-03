import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {Router} from '@angular/router';
import {NoDataComponent} from '../../shared/components/no-data/no-data.component';

/** Unknown address. */
@Component({
  selector: 'pcw-not-found-page',
  standalone: true,
  imports: [NoDataComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './not-found.component.html',
  styleUrl: './not-found.component.scss',
})
export class NotFoundComponent {
  private readonly router = inject(Router);

  protected home(): void {
    void this.router.navigateByUrl('/');
  }
}
