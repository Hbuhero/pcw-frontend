import {RouterLink} from '@angular/router';
import {
  ChangeDetectionStrategy, Component, computed, ElementRef, HostListener, inject, input, output, signal,
} from '@angular/core';
import {IconComponent} from '../core/icon.component';
import {AvatarComponent} from '../core/core.components';
import {IconButtonComponent} from '../actions/actions.components';
import {Tone, toneColor} from '../tone';

export interface NavChild {
  icon?:string;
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

/** Dark, grouped navigation rail. Links remain real links on desktop and in the drawer. */
@Component({
  selector:'ea-sidebar', standalone:true, imports:[RouterLink, IconComponent, AvatarComponent], changeDetection:ChangeDetectionStrategy.OnPush,
  template:`
    <a class="brand" [routerLink]="prefix() + '/dashboard'" (click)="select.emit('dashboard')">
      <img src="/assets/brand/pcw-icon.svg" width="32" height="32" alt=""/>
      <span><strong>{{ title() }}</strong><small>{{ subtitle() }}</small></span>
    </a>
    <nav aria-label="Main navigation">
      @for (module of modules(); track module.key) {
        <div class="group">
          @if (module.children?.length) {
            <h2>{{ module.label }}</h2>
            @for (child of module.children; track child.key) {
              <a [routerLink]="prefix() + '/' + (child.route || child.key)" [class.active]="active() === child.key"
                [attr.aria-current]="active() === child.key ? 'page' : null" (click)="select.emit(child.key)">
                <ea-icon [name]="child.icon || module.icon" [size]="18"/><span>{{ child.label }}</span>
              </a>
            }
          } @else {
            <a [routerLink]="prefix() + '/' + (module.route || module.key)" [class.active]="active() === module.key"
              [attr.aria-current]="active() === module.key ? 'page' : null" (click)="select.emit(module.key)">
              <ea-icon [name]="module.icon" [size]="18"/><span>{{ module.label }}</span>
            </a>
          }
        </div>
      }
    </nav>
    @if (user(); as u) {
      <div class="user"><ea-avatar [initials]="u.initials"/><span>{{ u.name }}<small>{{ u.role }}</small></span>
        @if (userMenu()) { <button type="button" aria-label="Sign out" (click)="userClick.emit()"><ea-icon name="logout" [size]="18"/></button> }
      </div>
    }
  `,
  styles:[`
    :host { display:flex; flex-direction:column; width:240px; height:100%; max-width:100%; background:#080804; color:#F5F5F0; border-right:1px solid #242420; }
    .brand { display:flex; gap:12px; align-items:center; padding:24px 18px 28px; text-decoration:none; color:#F5F5F0; }
    strong { font-size:16px; line-height:24px; font-weight:700; } small { display:block; font-size:12px; line-height:18px; color:#AEB1A8; }
    nav { flex:1; min-height:0; overflow:auto; padding:0 12px 20px; } .group + .group { margin-top:24px; }
    h2 { padding:0 12px; margin:0 0 8px; font-size:11px; line-height:18px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:#8F938A; }
    nav a { display:flex; align-items:center; gap:12px; position:relative; min-height:44px; padding:10px 12px; border-radius:8px; color:#D1D3CC; text-decoration:none; font-size:14px; transition:background var(--duration-fast),color var(--duration-fast); }
    nav a:hover { background:#21211E; color:#FFFFFF; } nav a.active { background:#2D2D2D; color:var(--color-accent); font-weight:600; }
    nav a.active:before { content:''; position:absolute; left:0; height:22px; width:3px; background:var(--color-accent); border-radius:2px; }
    nav a:focus-visible,.brand:focus-visible { outline:2px solid var(--color-accent); outline-offset:2px; }
    .user { border-top:1px solid #2D2D2D; padding:16px; display:flex; gap:8px; align-items:center; font-size:14px; } .user span { min-width:0; overflow-wrap:anywhere; }
    button { min-width:44px; min-height:44px; border:0; background:transparent; color:#D1D3CC; cursor:pointer; }
  `],
})
export class SidebarComponent {
  readonly title=input('Portico'); readonly subtitle=input('Construction Works'); readonly modules=input<NavModule[]>([]);
  readonly active=input<string | null>(null); readonly prefix=input(''); readonly open=input<Record<string,boolean>>({});
  readonly user=input<NavUser | null>(null); readonly userMenu=input(false);
  readonly select=output<string>(); readonly toggle=output<{key:string;open:boolean}>(); readonly userClick=output<void>();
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
    :host { height:var(--header-height); flex-shrink:0; padding:0 var(--pad-page); border-bottom:1px solid var(--color-border); display:flex; align-items:center; gap:16px; background:var(--color-surface); }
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
