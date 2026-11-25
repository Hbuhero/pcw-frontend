import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';
import {
  Bell, Building2, CalendarDays, Camera, Copy, Download, Eye, EyeOff, Filter, Fingerprint, Globe, Home, Image as ImageIcon, Info, KeyRound, List, Wallet,
  Languages, LogOut, LucideAngularModule, LucideIconData, Mail, Map as MapIcon, Menu, MoreHorizontal, Pencil, Phone,
  Printer, RefreshCw, RotateCcw, Settings, Trash2, Type as TypeIcon, Upload, ZoomIn, ZoomOut,
} from 'lucide-angular';

/** The kit's own glyphs, copied verbatim from the design (components/core/Icon.jsx). */
export const ICONS: Record<string, string> = {
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l4 2',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M22 21v-2a4 4 0 0 0-3-3.87',
  cal: 'M4 5h16v16H4zM4 10h16M9 3v4M15 3v4',
  chart: 'M4 20V10M10 20V4M16 20v-8M22 20H2',
  sliders: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  cpu: 'M5 5h14v14H5zM9 9h6v6H9zM9 1v4M15 1v4M9 19v4M15 19v4M1 9h4M1 15h4M19 9h4M19 15h4',
  shield: 'M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z',
  user: 'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4 21a8 8 0 0 1 16 0',
  alert: 'M12 3 2 20h20zM12 9v5M12 17h.01',
  up: 'M7 17 17 7M7 7h10v10',
  down: 'M17 7 7 17M17 17H7V7',
  plus: 'M12 5v14M5 12h14',
  check: 'M20 6 9 17l-5-5',
  file: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h7M10 17h7',
  wifi: 'M5 12.5a10 10 0 0 1 14 0M8 16a5.5 5.5 0 0 1 8 0M12 20h.01',
  pin: 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1',
  moon: 'M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10z',
  send: 'M22 2 11 13M22 2l-7 20-4-9-9-4z',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-4.3-4.3',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  close: 'M18 6 6 18M6 6l12 12',
  chevronDown: 'm6 9 6 6 6-6',
  chevronRight: 'm9 18 6-6-6-6',
  chevronLeft: 'm15 18-6-6 6-6',
  logo: 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
};

/** Lucide glyphs for everything outside the kit set (README › ICONOGRAPHY). */
export const LUCIDE: Record<string, LucideIconData> = {
  bell: Bell, building: Building2, camera: Camera, copy: Copy, download: Download, eye: Eye, eyeOff: EyeOff,
  filter: Filter, fingerprint: Fingerprint, globe: Globe, image: ImageIcon, info: Info, key: KeyRound,
  languages: Languages, logout: LogOut, mail: Mail, map: MapIcon, menu: Menu, more: MoreHorizontal, edit: Pencil,
  phone: Phone, print: Printer, refresh: RefreshCw, undo: RotateCcw, settings: Settings, trash: Trash2,
  text: TypeIcon, upload: Upload, zoomIn: ZoomIn, zoomOut: ZoomOut,
  home: Home, calendar: CalendarDays, wallet: Wallet, list: List,
};

/**
 * Material Icons and template SVG names still found in stored table / button configs, mapped onto
 * kit or Lucide glyphs so legacy configuration keeps rendering in the new style.
 */
export const ALIASES: Record<string, string> = {
  add: 'plus', add_circle: 'plus', add_circle_outline: 'plus', create: 'edit', mode_edit: 'edit', edit_note: 'edit',
  delete: 'trash', delete_outline: 'trash', trash_delete: 'trash', remove_circle: 'trash',
  visibility: 'eye', s_view: 'eye', preview: 'eye', visibility_off: 'eyeOff',
  file_download: 'download', cloud_download: 'download', export: 'download', excel: 'download', excel_report: 'download',
  pdf_report: 'file', word_report: 'file', picture_as_pdf: 'file', description: 'file', article: 'file', grid_on: 'grid',
  upload: 'upload', file_upload: 'upload', cloud_upload: 'upload', attach_file: 'file',
  close: 'close', clear: 'close', cancel: 'close', done: 'check', done_all: 'check', check_circle: 'check', task_alt: 'check',
  search: 'search', filter_list: 'filter', tune: 'sliders', settings: 'settings',
  more_vert: 'more', more_horiz: 'more', option: 'more', menu: 'menu',
  info: 'info', info_outline: 'info', help: 'info', warning: 'alert', error: 'alert', error_outline: 'alert', report: 'alert',
  print: 'print', refresh: 'refresh', autorenew: 'refresh', undo: 'undo', replay: 'undo',
  person: 'user', account_circle: 'user', people: 'users', group: 'users', groups: 'users',
  calendar_today: 'cal', event: 'cal', date_range: 'cal', schedule: 'clock', access_time: 'clock', alarm: 'clock',
  location_on: 'pin', place: 'pin', map: 'map', email: 'mail', mail: 'mail', phone: 'phone', call: 'phone',
  lock: 'lock', lock_outline: 'lock', key: 'key', vpn_key: 'key', security: 'shield', admin_panel_settings: 'shield',
  logout: 'logout', exit_to_app: 'logout', notifications: 'bell', image: 'image', photo_camera: 'camera',
  send: 'send', dashboard: 'grid', bar_chart: 'chart', insights: 'chart', wifi: 'wifi', devices: 'cpu', memory: 'cpu',
  arrow_back: 'chevronLeft', chevron_left: 'chevronLeft', chevron_right: 'chevronRight', arrow_forward: 'chevronRight',
  expand_more: 'chevronDown', keyboard_arrow_down: 'chevronDown', arrow_upward: 'up', arrow_downward: 'down',
  trending_up: 'up', trending_down: 'down', content_copy: 'copy', fingerprint: 'fingerprint', language: 'globe',
  translate: 'languages', zoom_in: 'zoomIn', zoom_out: 'zoomOut', accessibility: 'user', light_mode: 'sun', dark_mode: 'moon',
  table_chart: 'grid', view_module: 'grid', check_box: 'check', save: 'check',
};

export type IconName = keyof typeof ICONS | keyof typeof LUCIDE | string;

/** Stroke icon on a 24px grid, round caps and joins. The only icon component in the app. */
@Component({
  selector: 'ea-icon',
  standalone: true,
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {class: 'ea-icon', 'aria-hidden': 'true'},
  template: `
    @if (path(); as p) {
      <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 24 24" fill="none" [attr.stroke]="color()"
           [attr.stroke-width]="stroke()" stroke-linecap="round" stroke-linejoin="round">
        <path [attr.d]="p"/>
      </svg>
    } @else if (lucide(); as l) {
      <lucide-icon [img]="l" [size]="size()" [color]="color()" [strokeWidth]="stroke()"/>
    }
  `,
  styles: [`
    :host { display: inline-flex; flex-shrink: 0; line-height: 0; }
    svg { display: block; }
  `],
})
export class IconComponent {
  readonly name = input<IconName>('');
  /** Raw path data; wins over name. */
  readonly d = input<string | null>(null);
  readonly size = input<number>(16);
  readonly color = input<string>('currentColor');
  readonly stroke = input<number>(2);

  private readonly resolved = computed(() => {
    const n = (this.name() || '').trim();
    return ICONS[n] || LUCIDE[n] ? n : ALIASES[n] || n;
  });
  protected readonly path = computed(() => this.d() || ICONS[this.resolved()] || null);
  protected readonly lucide = computed(() => LUCIDE[this.resolved()] || null);
}
