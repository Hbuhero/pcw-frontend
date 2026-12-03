import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet} from '@angular/router';
import {filter} from 'rxjs';
import {PcwAccessService} from '../../../services/access.service';

@Component({
  selector: 'pcw-system-settings',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './system-settings.component.html',
  styleUrl: './system-settings.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SystemSettingsComponent {
  protected readonly access = inject(PcwAccessService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  constructor() {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      takeUntilDestroyed(),
    ).subscribe(() => this.openDefaultSection());
  }

  private openDefaultSection(): void {
    if (this.route.snapshot.firstChild) return;

    const section = this.access.can('can_view_currencies') ? 'currencies' : 'work-categories';
    void this.router.navigate([section], {relativeTo: this.route, replaceUrl: true});
  }
}
