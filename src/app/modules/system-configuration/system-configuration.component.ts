import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {RouterLink, RouterLinkActive, RouterOutlet} from '@angular/router';
import {AuthService} from '../../services/auth.service';
import {CONFIGURATION_SECTIONS, sectionAllowed} from './sections';

/** /admin/system-configuration: a side menu of the sections this person may open, and the open section. */
@Component({
  selector: 'pcw-system-configuration-page',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './system-configuration.component.html',
  styleUrl: './system-configuration.component.scss',
})
export class SystemConfigurationComponent {
  private readonly auth = inject(AuthService);
  protected readonly sections = computed(() => CONFIGURATION_SECTIONS.filter(s => sectionAllowed(s, p => this.auth.hasPermission(p))));
}
