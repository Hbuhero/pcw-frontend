import {ChangeDetectionStrategy, Component, computed, inject} from '@angular/core';
import {RouterLink, RouterLinkActive, RouterOutlet} from '@angular/router';
import {AccessService} from '../../services/access.service';
import {CONFIGURATION_SECTIONS, sectionAllowed} from './sections';

/** /admin/system-configuration: a side menu of the sections this person may open, and the open section. */
@Component({
  selector: 'pcw-system-configuration-page',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="sections" aria-label="System configuration sections">
      @for (section of sections(); track section.path) {
        <a [routerLink]="section.path" routerLinkActive="active" ariaCurrentWhenActive="page">
          <strong>{{ section.title }}</strong><span>{{ section.sub }}</span>
        </a>
      }
    </nav>
    <section class="workspace"><router-outlet/></section>
  `,
  styles: [`
    :host { display:grid; grid-template-columns:240px minmax(0,1fr); gap:24px; align-items:start; min-width:0; }
    .sections { display:grid; gap:2px; position:sticky; top:16px; }
    .sections a { display:grid; gap:2px; padding:10px 12px; border-radius:8px; color:var(--color-text); text-decoration:none; border-left:3px solid transparent; }
    .sections a:hover { background:var(--color-surface-subtle); }
    .sections a.active { background:var(--color-surface-subtle); border-left-color:var(--color-accent-ink); }
    .sections a:focus-visible { outline:none; box-shadow:var(--ring-focus); }
    .sections strong { font-size:14px; font-weight:600; } .sections span { color:var(--color-text-secondary); font-size:12px; line-height:16px; }
    .workspace { min-width:0; }
    @media (max-width:959px) {
      :host { grid-template-columns:minmax(0,1fr); }
      .sections { position:static; display:flex; gap:8px; overflow-x:auto; padding-bottom:4px; scroll-snap-type:x proximity; }
      .sections a { flex:none; border:1px solid var(--color-border); border-left-width:1px; scroll-snap-align:start; }
      .sections a.active { border-color:var(--color-accent-ink); } .sections span { display:none; }
    }
  `],
})
export class SystemConfigurationPage {
  private readonly access = inject(AccessService);
  protected readonly sections = computed(() => CONFIGURATION_SECTIONS.filter(s => sectionAllowed(s, p => this.access.canAny(p))));
}
