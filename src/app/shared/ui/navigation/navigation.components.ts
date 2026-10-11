import {
  ChangeDetectionStrategy, Component, computed, ElementRef, HostListener, inject, input, output, signal,
} from '@angular/core';
import {IconComponent} from '../core/icon.component';
import {AvatarComponent} from '../core/core.components';
import {IconButtonComponent} from '../actions/actions.components';
import {Tone, toneColor} from '../tone';

export interface NavChild {
  key: string;
  label: string;
  badge?: string | null;
  badgeTone?: Tone;
  /** Route path under `/` to navigate to when the child is selected. */
  route?: string;
}

export interface NavModule {
  key: string;
  label: string;
  icon: string;
  badge?: string | null;
  badgeTone?: Tone;
  children?: NavChild[] | null;
  /** Route path under `/` for a single-page module. Defaults to the module key. */
  route?: string;
}

export interface NavUser {
  name: string;
  role: string;
  initials: string;
}

/**
 * 256px glass-2 sidebar: brand block, modules with expandable sub-pages and tone badges,
 * signed-in user at the foot. A module with one page renders as a single row.
 */
@Component({
  selector: 'ea-sidebar',
  standalone: true,
  imports: [IconComponent, AvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="brand">
      <div class="mark"></div>
      <div class="words">
        <div class="name">{{ title() }}</div>
        <div class="line">{{ subtitle() }}</div>
      </div>
    </div>
    <div class="mods">
      @for (m of modules(); track m.key) {
        @let kids = m.children || [];
        @let single = !kids.length;
        @let isActive = single ? active() === m.key : hasActive(kids);
        @let isOpen = !single && (!!open()[m.key] || isActive);
        <div class="mod">
          <div class="row" [class.active]="isActive" [class.single]="single" role="button" tabindex="0"
               (click)="click(m, single, isOpen, isActive)" (keydown.enter)="click(m, single, isOpen, isActive)">
            <ea-icon [name]="m.icon" [size]="17" [color]="isActive ? 'var(--accent)' : 'var(--text-3)'" [stroke]="1.9"/>
            <span class="label">{{ m.label }}</span>
            @if (m.badge && !isOpen) {
              <div class="badge" [style.--tone]="tc(m.badgeTone || 'rose')" [class.amber]="m.badgeTone === 'amber'">{{ m.badge }}</div>
            }
            @if (!single) {
              <ea-icon name="chevronDown" [size]="12" color="var(--text-4)" [stroke]="2.6" class="chev" [class.up]="isOpen"/>
            }
          </div>
          @if (isOpen) {
            <div class="kids">
              @for (c of kids; track c.key) {
                <div class="kid" [class.on]="c.key === active()" role="button" tabindex="0"
                     (click)="select.emit(c.key)" (keydown.enter)="select.emit(c.key)">
                  <span class="label">{{ c.label }}</span>
                  @if (c.badge) { <div class="kbadge" [style.color]="tc(c.badgeTone || 'rose')">{{ c.badge }}</div> }
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
    @if (user(); as u) {
      <div class="user" [class.clickable]="userMenu()" (click)="userClick.emit()">
        <ea-avatar [initials]="u.initials"/>
        <div class="who">
          <div class="un">{{ u.name }}</div>
          <div class="ur">{{ u.role }}</div>
        </div>
        @if (userMenu()) { <ea-icon name="logout" [size]="15" color="var(--text-4)" [stroke]="2.2"/> }
      </div>
    }
  `,
  styles: [`
    :host {
      position: relative; width: var(--sidebar-w); flex-shrink: 0; height: 100%; display: flex; flex-direction: column;
      border-right: 1px solid var(--rule); background: var(--glass-2);
    }
    .brand { display: flex; align-items: center; gap: 11px; padding: 20px 18px 18px; }
    .mark {
      width: 36px; height: 36px; border-radius: var(--r-logo); flex-shrink: 0;
      background: var(--brand-mark) center / cover no-repeat;
    }
    .words { min-width: 0; }
    .name { font-size: 15px; font-weight: 700; letter-spacing: -.2px; }
    .line { font-size: 10px; font-weight: 600; color: var(--text-4); letter-spacing: .3px; }
    .mods { flex: 1; overflow-y: auto; overflow-x: hidden; padding: 2px 10px 14px; display: flex; flex-direction: column; gap: 2px; }
    .mod { display: flex; flex-direction: column; }
    .row {
      display: flex; align-items: center; gap: 11px; padding: 11px 12px; border-radius: var(--r-nav); cursor: pointer;
      border: 1px solid transparent; outline: none;
    }
    .row:hover { background: var(--glass-hi); }
    .row:focus-visible { box-shadow: var(--ring-focus); }
    .row.active { background: color-mix(in oklab, var(--accent) 7%, transparent); }
    .row.active.single {
      background: color-mix(in oklab, var(--accent) 13%, transparent);
      border-color: color-mix(in oklab, var(--accent) 30%, transparent);
    }
    .row .label { flex: 1; font-size: 13.5px; font-weight: 600; color: var(--text-2); }
    .row.active .label { font-weight: 700; color: var(--text-1); }
    .badge {
      min-width: 20px; height: 20px; padding: 0 6px; border-radius: var(--r-pill); display: flex; align-items: center; justify-content: center;
      font-size: 10.5px; font-weight: 800; color: var(--tone); background: color-mix(in oklab, var(--tone) 20%, transparent);
    }
    .badge.amber { background: color-mix(in oklab, var(--tone) 22%, transparent); }
    .chev { transition: transform .15s; }
    .chev.up { transform: rotate(180deg); }
    .kids { display: flex; flex-direction: column; gap: 1px; margin: 3px 0 6px 21px; padding-left: 14px; border-left: 1px solid var(--rule); }
    .kid { display: flex; align-items: center; gap: 8px; padding: 8px 11px; border-radius: var(--r-subnav); cursor: pointer; outline: none; }
    .kid:hover { background: var(--glass-hi); }
    .kid:focus-visible { box-shadow: var(--ring-focus); }
    .kid.on { background: color-mix(in oklab, var(--accent) 13%, transparent); }
    .kid .label { flex: 1; font-size: 12.5px; font-weight: 600; color: var(--text-3); }
    .kid.on .label { font-weight: 700; color: var(--text-1); }
    .kbadge { font-size: 10.5px; font-weight: 800; }
    .user { flex-shrink: 0; padding: 13px 16px; border-top: 1px solid var(--rule); display: flex; align-items: center; gap: 10px; }
    .user.clickable { cursor: pointer; }
    .user.clickable:hover { background: var(--glass-hi); }
    .who { flex: 1; min-width: 0; }
    .un { font-size: 12.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ur { font-size: 10.5px; font-weight: 600; color: var(--text-4); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  `],
})
export class SidebarComponent {
  readonly title = input('eAttendance');
  readonly subtitle = input('JAMHURI YA MUUNGANO WA TANZANIA');
  readonly modules = input<NavModule[]>([]);
  readonly active = input<string | null>(null);
  readonly open = input<Record<string, boolean>>({});
  readonly user = input<NavUser | null>(null);
  /** Show a sign-out affordance on the user row. */
  readonly userMenu = input(false);
  readonly select = output<string>();
  readonly toggle = output<{key: string; open: boolean}>();
  readonly userClick = output<void>();
  protected readonly tc = toneColor;

  protected hasActive(kids: NavChild[]): boolean {
    return kids.some(c => c.key === this.active());
  }

  protected click(m: NavModule, single: boolean, isOpen: boolean, isActive: boolean): void {
    if (single) this.select.emit(m.key);
    else if (isOpen && !isActive) this.toggle.emit({key: m.key, open: false});
    else this.select.emit(m.children![0].key);
  }
}

/** Main-column header band: left slot (crumbs) and right actions. */
@Component({
  selector: 'ea-top-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="left"><ng-content select="[left]"/></div>
    <div class="right"><ng-content/></div>
  `,
  styles: [`
    :host { flex-shrink: 0; padding: 13px 26px; border-bottom: 1px solid var(--rule); display: flex; align-items: center; gap: 16px; }
    .left { display: flex; align-items: center; min-width: 0; flex: 1; }
    .right { display: flex; align-items: center; gap: 9px; flex-shrink: 0; }
  `],
})
export class TopBarComponent {}

export interface Crumb {
  tag: string;
  name: string;
  /** Present when the crumb is navigable (at or below the user's minimum depth). */
  onClick?: (() => void) | null;
}

/** NATION > MINISTRY > INSTITUTION > BRANCH chain; the last is accent; a lock pill states the scope. */
@Component({
  selector: 'ea-scope-crumbs',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (c of items(); track $index; let last = $last) {
      <div class="seg">
        <div class="crumb" [class.last]="last" [class.link]="!last && !!c.onClick" (click)="!last && c.onClick && c.onClick()">
          <div class="tag">{{ c.tag }}</div>
          <div class="nm">{{ c.name }}</div>
        </div>
        @if (!last) { <ea-icon name="chevronRight" [size]="12" color="var(--text-4)" [stroke]="2.6"/> }
      </div>
    }
    @if (lockNote()) {
      <div class="lock">
        <ea-icon name="lock" [size]="11" color="var(--text-3)" [stroke]="2.4"/>
        <span>{{ lockNote() }}</span>
      </div>
    }
  `,
  styles: [`
    :host { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; min-width: 0; flex: 1; }
    .seg { display: flex; align-items: center; gap: 7px; }
    .crumb {
      display: flex; align-items: center; gap: 8px; padding: 6px 12px; border-radius: var(--r-pill);
      background: var(--glass-2); border: 1px solid var(--glass-border);
    }
    .crumb.link { cursor: pointer; }
    .crumb.link:hover { background: var(--glass); }
    .crumb.last {
      background: color-mix(in oklab, var(--accent) 12%, transparent);
      border-color: color-mix(in oklab, var(--accent) 30%, transparent);
    }
    .tag { font-size: 9px; font-weight: 700; letter-spacing: .9px; color: var(--text-4); }
    .crumb.last .tag { color: var(--accent); }
    .nm { font-size: 12.5px; font-weight: 700; color: var(--text-2); max-width: 260px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .crumb.last .nm { color: var(--text-1); }
    .lock { display: flex; align-items: center; gap: 6px; padding: 6px 11px; border-radius: var(--r-pill); background: var(--track); }
    .lock span { font-size: 10.5px; font-weight: 700; color: var(--text-3); white-space: nowrap; }
  `],
})
export class ScopeCrumbsComponent {
  readonly items = input<Crumb[]>([]);
  readonly lockNote = input<string | null>(null);
}

export interface RoleOption {
  key: string;
  short: string;
  name: string;
  group: string;
  note?: string;
}

/** "VIEWING AS" pill opening a 640px two-column role menu grouped by tier. */
@Component({
  selector: 'ea-role-switcher',
  standalone: true,
  imports: [IconComponent, AvatarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pill" role="button" tabindex="0" (click)="open.set(!open())" (keydown.enter)="open.set(!open())">
      <ea-avatar variant="accent" [size]="28" [initials]="cur()?.short || ''"/>
      <div>
        <div class="lbl">{{ label() }}</div>
        <div class="nm">{{ cur()?.name }}</div>
      </div>
      <ea-icon name="chevronDown" [size]="12" color="var(--text-3)" [stroke]="2.4"/>
    </div>
    @if (open()) {
      <div class="menu">
        @for (g of groups(); track g.title) {
          <div class="grp">
            <div class="gt">{{ g.title }}</div>
            @for (r of g.roles; track r.key) {
              <div class="opt" [class.on]="r.key === value()" (click)="pick(r.key)">
                <ea-avatar variant="code" [size]="26" [initials]="r.short" [active]="r.key === value()"/>
                <div class="ob">
                  <div class="on">{{ r.name }}</div>
                  @if (r.note) { <div class="nt">{{ r.note }}</div> }
                </div>
              </div>
            }
          </div>
        }
      </div>
    }
  `,
  styles: [`
    :host { position: relative; }
    .pill {
      display: flex; align-items: center; gap: 10px; padding: 6px 13px 6px 8px; border-radius: var(--r-pill); cursor: pointer;
      background: var(--glass); border: 1px solid var(--glass-border); outline: none;
    }
    .pill:hover { background: var(--glass-hi); }
    .pill:focus-visible { box-shadow: var(--ring-focus); }
    .lbl { font-size: 9px; font-weight: 700; letter-spacing: 1px; color: var(--text-4); }
    .nm { font-size: 12.5px; font-weight: 700; margin-top: 1px; }
    .menu {
      position: absolute; top: 50px; right: 0; width: var(--role-menu-w); z-index: 90; padding: 10px; border-radius: var(--r-card);
      background: var(--drawer); border: 1px solid var(--glass-border);
      backdrop-filter: blur(var(--blur-menu)); -webkit-backdrop-filter: blur(var(--blur-menu));
      box-shadow: var(--shadow-pop); animation: riseIn var(--dur-pop) var(--ease-out);
    }
    .grp { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3px; padding-bottom: 5px; }
    .gt { grid-column: 1 / -1; font-size: 9.5px; font-weight: 700; letter-spacing: 1.1px; color: var(--text-4); padding: 8px 12px 4px; text-transform: uppercase; }
    .opt {
      display: flex; align-items: flex-start; gap: 10px; padding: 9px 11px; border-radius: var(--r-nav); cursor: pointer;
      border: 1px solid transparent;
    }
    .opt:hover { background: var(--glass-hi); }
    .opt.on {
      background: color-mix(in oklab, var(--accent) 12%, transparent);
      border-color: color-mix(in oklab, var(--accent) 28%, transparent);
    }
    .ob { flex: 1; min-width: 0; }
    .on { font-size: 12.5px; font-weight: 700; }
    .nt { font-size: 10.5px; font-weight: 500; color: var(--text-3); margin-top: 2px; line-height: 1.4; }
  `],
})
export class RoleSwitcherComponent {
  readonly roles = input<RoleOption[]>([]);
  readonly value = input<string | null>(null);
  readonly label = input('VIEWING AS');
  readonly valueChange = output<string>();
  protected readonly open = signal(false);
  private readonly host = inject(ElementRef<HTMLElement>);

  protected readonly cur = computed(() => this.roles().find(r => r.key === this.value()) || this.roles()[0]);
  protected readonly groups = computed(() => {
    const out: {title: string; roles: RoleOption[]}[] = [];
    for (const r of this.roles()) {
      let g = out.find(x => x.title === r.group);
      if (!g) out.push((g = {title: r.group, roles: []}));
      g.roles.push(r);
    }
    return out;
  });

  @HostListener('document:mousedown', ['$event'])
  protected outside(e: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) this.open.set(false);
  }

  @HostListener('window:keydown.escape')
  protected esc(): void {
    this.open.set(false);
  }

  protected pick(k: string): void {
    this.open.set(false);
    this.valueChange.emit(k);
  }
}

/** Sun / moon icon button that flips the theme. */
@Component({
  selector: 'ea-theme-toggle',
  standalone: true,
  imports: [IconButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ea-icon-button [icon]="theme() === 'dark' ? 'sun' : 'moon'" [size]="34" [iconSize]="16"
                    [label]="theme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'" (pressed)="toggle.emit()"/>
  `,
})
export class ThemeToggleComponent {
  readonly theme = input<'dark' | 'light'>('dark');
  readonly toggle = output<void>();
}

/** Kicker / 24px title / sub-line on the left, one primary action on the right. */
@Component({
  selector: 'ea-page-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="body">
      <ng-content select="[back]"/>
      @if (kicker()) { <div class="kicker">{{ kicker() }}</div> }
      <div class="title">{{ title() }}</div>
      @if (sub()) { <div class="sub">{{ sub() }}</div> }
    </div>
    <ng-content/>
  `,
  styles: [`
    :host { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; margin-bottom: 18px; }
    .body { min-width: 0; }
    .kicker { font-size: 10px; font-weight: 700; letter-spacing: 1.2px; color: var(--text-4); }
    .title { font-size: 24px; font-weight: 800; letter-spacing: -.6px; margin-top: 5px; }
    .sub { font-size: 12.5px; font-weight: 500; color: var(--text-3); margin-top: 4px; }
  `],
})
export class PageHeaderComponent {
  readonly kicker = input<string | null>(null);
  readonly title = input('');
  readonly sub = input<string | null>(null);
}
