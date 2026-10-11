import {
  ChangeDetectionStrategy, Component, computed, ElementRef, HostListener, inject, input, output, signal,
} from '@angular/core';
import {IconComponent} from '../core/icon.component';
import {FIELD_STYLES, FieldValueAccessor, provideValueAccessor} from './field';
import {nf, Tone, toneColor} from '../tone';

/** Single-line field: uppercase label, glass box, optional leading icon and trailing suffix. */
@Component({
  selector: 'ea-input',
  standalone: true,
  imports: [IconComponent],
  providers: [provideValueAccessor(() => InputComponent)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="wrap">
      @if (label()) { <span class="label">{{ label() }}@if (required()) {<span class="req"> *</span>}</span> }
      <div class="box" [class.focus]="focus()" [class.error]="!!error()" [class.disabled]="isDisabled()">
        @if (icon()) { <ea-icon [name]="icon()!" [size]="14" color="var(--text-4)" [stroke]="2.2"/> }
        <input class="text" [type]="type()" [value]="value() ?? ''" [placeholder]="placeholder()"
               [disabled]="isDisabled()" [attr.maxlength]="maxLength()" [attr.autocomplete]="autocomplete()"
               [attr.name]="name()" [required]="required()" [readOnly]="readonly()"
               (input)="commit($any($event.target).value)" (focus)="focus.set(true)"
               (blur)="focus.set(false); onTouched(); blurred.emit()"/>
        @if (suffix()) { <span class="suffix">{{ suffix() }}</span> }
        <ng-content select="[suffix]"/>
      </div>
      @if (error() || hint()) { <span class="note" [class.error]="!!error()">{{ error() || hint() }}</span> }
    </label>
  `,
  styles: [FIELD_STYLES, `
    .wrap { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
    .suffix { font-size: 12px; font-weight: 700; color: var(--text-3); }
  `],
})
export class InputComponent extends FieldValueAccessor<string> {
  readonly label = input<string | null>(null);
  readonly placeholder = input('');
  readonly type = input('text');
  readonly hint = input<string | null>(null);
  readonly error = input<string | null>(null);
  readonly icon = input<string | null>(null);
  readonly suffix = input<string | null>(null);
  readonly required = input(false);
  readonly disabled = input(false);
  readonly readonly = input(false);
  readonly maxLength = input<number | null>(null);
  readonly name = input<string | null>(null);
  readonly autocomplete = input<string | null>(null);
  readonly blurred = output<void>();
  protected readonly focus = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
}

/** Multi-line field sharing the Input box. */
@Component({
  selector: 'ea-textarea',
  standalone: true,
  providers: [provideValueAccessor(() => TextareaComponent)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label class="wrap">
      @if (label()) { <span class="label">{{ label() }}@if (required()) {<span class="req"> *</span>}</span> }
      <div class="box area" [class.focus]="focus()" [class.error]="!!error()" [class.disabled]="isDisabled()">
        <textarea class="text" [rows]="rows()" [value]="value() ?? ''" [placeholder]="placeholder()"
                  [disabled]="isDisabled()" [attr.maxlength]="maxLength()"
                  (input)="commit($any($event.target).value)" (focus)="focus.set(true)"
                  (blur)="focus.set(false); onTouched()"></textarea>
      </div>
      @if (error() || hint()) { <span class="note" [class.error]="!!error()">{{ error() || hint() }}</span> }
    </label>
  `,
  styles: [FIELD_STYLES, `
    .wrap { display: flex; flex-direction: column; gap: 7px; min-width: 0; }
    .area { align-items: stretch; }
    textarea.text { resize: vertical; line-height: 1.5; font-weight: 500; }
  `],
})
export class TextareaComponent extends FieldValueAccessor<string> {
  readonly label = input<string | null>(null);
  readonly placeholder = input('');
  readonly rows = input(4);
  readonly hint = input<string | null>(null);
  readonly error = input<string | null>(null);
  readonly required = input(false);
  readonly disabled = input(false);
  readonly maxLength = input<number | null>(null);
  protected readonly focus = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
}

export interface SelectOption<T = unknown> {
  value: T;
  label: string;
  note?: string;
  disabled?: boolean;
}

/** Dropdown on the field box; drawer-glass panel with optional search and a tick on the chosen row. */
@Component({
  selector: 'ea-select',
  standalone: true,
  imports: [IconComponent],
  providers: [provideValueAccessor(() => SelectComponent)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (label()) { <span class="label">{{ label() }}@if (required()) {<span class="req"> *</span>}</span> }
    <div class="box trigger" tabindex="0" role="combobox" [attr.aria-expanded]="open()"
         [class.focus]="open()" [class.error]="!!error()" [class.disabled]="isDisabled()"
         (click)="toggle()" (keydown.enter)="toggle()" (keydown.space)="toggle(); $event.preventDefault()"
         (keydown.escape)="open.set(false)">
      <span class="current" [class.placeholder]="!selected()">{{ selected()?.label || placeholder() }}</span>
      <ea-icon name="chevronDown" [size]="12" color="var(--text-3)" [stroke]="2.4" class="chev" [class.up]="open()"/>
    </div>
    @if (error() || hint()) { <span class="note" [class.error]="!!error()">{{ error() || hint() }}</span> }
    @if (open()) {
      <div class="panel" [style.top.px]="label() ? 72 : 52" role="listbox">
        @if (searchable()) {
          <div class="search">
            <ea-icon name="search" [size]="13" color="var(--text-4)" [stroke]="2.2"/>
            <input class="text" placeholder="Search" [value]="q()" (input)="q.set($any($event.target).value)" #s
                   (click)="$event.stopPropagation()"/>
          </div>
        }
        @for (o of list(); track $index) {
          <div class="opt" role="option" [class.on]="o.value === value()" [class.off]="o.disabled"
               [attr.aria-selected]="o.value === value()" (click)="pick(o)">
            <div class="opt-body">
              <div class="opt-label">{{ o.label }}</div>
              @if (o.note) { <div class="opt-note">{{ o.note }}</div> }
            </div>
            @if (o.value === value()) { <ea-icon name="check" [size]="13" color="var(--accent)" [stroke]="2.6"/> }
          </div>
        }
        @if (!list().length) { <div class="empty">No matches</div> }
      </div>
    }
  `,
  styles: [FIELD_STYLES, `
    :host { position: relative; }
    .trigger { cursor: pointer; outline: none; }
    .box.disabled { cursor: not-allowed; }
    .current { flex: 1; min-width: 0; font-size: 13px; font-weight: 600; color: var(--text-1); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .current.placeholder { color: var(--text-4); }
    .chev { transition: transform .15s; }
    .chev.up { transform: rotate(180deg); }
    .panel {
      position: absolute; left: 0; right: 0; z-index: 60; padding: 6px; border-radius: var(--r-inner);
      background: var(--drawer); border: 1px solid var(--glass-border);
      backdrop-filter: blur(var(--blur-menu)); -webkit-backdrop-filter: blur(var(--blur-menu));
      box-shadow: var(--shadow-pop); animation: riseIn var(--dur-pop) var(--ease-out); max-height: 280px; overflow-y: auto;
    }
    .search {
      display: flex; align-items: center; gap: 8px; padding: 8px 11px; margin: 0 0 4px; border-radius: var(--r-subnav);
      background: var(--glass-2); border: 1px solid var(--glass-border);
    }
    .search .text { font-size: 12px; }
    .opt { display: flex; align-items: center; gap: 8px; padding: 8px 11px; border-radius: var(--r-subnav); cursor: pointer; }
    .opt:hover { background: var(--glass-hi); }
    .opt.on { background: color-mix(in oklab, var(--accent) 13%, transparent); }
    .opt.off { opacity: .45; cursor: not-allowed; }
    .opt-body { flex: 1; min-width: 0; }
    .opt-label { font-size: 12.5px; font-weight: 600; color: var(--text-2); }
    .opt.on .opt-label { font-weight: 700; color: var(--text-1); }
    .opt-note { font-size: 10.5px; font-weight: 500; color: var(--text-3); margin-top: 2px; }
    .empty { padding: 12px 11px; font-size: 12px; font-weight: 600; color: var(--text-3); }
  `],
})
export class SelectComponent<T = unknown> extends FieldValueAccessor<T> {
  readonly label = input<string | null>(null);
  readonly options = input<SelectOption<T>[]>([]);
  readonly placeholder = input('Select');
  readonly searchable = input(false);
  readonly hint = input<string | null>(null);
  readonly error = input<string | null>(null);
  readonly required = input(false);
  readonly disabled = input(false);
  readonly selectionChange = output<SelectOption<T>>();

  protected readonly open = signal(false);
  protected readonly q = signal('');
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly selected = computed(() => this.options().find(o => o.value === this.value()));
  protected readonly list = computed(() => {
    const q = this.q().toLowerCase();
    return this.options().filter(o => !q || o.label.toLowerCase().includes(q));
  });
  private readonly host = inject(ElementRef<HTMLElement>);

  @HostListener('document:mousedown', ['$event'])
  protected outside(e: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(e.target as Node)) {
      this.open.set(false);
      this.onTouched();
    }
  }

  protected toggle(): void {
    if (!this.isDisabled()) this.open.update(o => !o);
  }

  protected pick(o: SelectOption<T>): void {
    if (o.disabled) return;
    this.commit(o.value);
    this.selectionChange.emit(o);
    this.open.set(false);
    this.q.set('');
    this.onTouched();
  }
}

/** 18px rounded box; accent fill with a tick when on. Optional sub-line. */
@Component({
  selector: 'ea-checkbox',
  standalone: true,
  imports: [IconComponent],
  providers: [provideValueAccessor(() => CheckboxComponent)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[class.disabled]': 'isDisabled()', '(click)': 'toggle()'},
  template: `
    <div class="box" role="checkbox" tabindex="0" [attr.aria-checked]="!!value()" [class.on]="!!value()"
         (keydown.space)="toggle(); $event.preventDefault()">
      @if (value()) { <ea-icon name="check" [size]="12" color="var(--accent-on)" [stroke]="3"/> }
    </div>
    @if (label() || sub()) {
      <div class="txt">
        <div class="lbl">{{ label() }}<ng-content/></div>
        @if (sub()) { <div class="sub">{{ sub() }}</div> }
      </div>
    }
  `,
  styles: [`
    :host { display: flex; align-items: flex-start; gap: 10px; cursor: pointer; }
    :host(.disabled) { cursor: not-allowed; opacity: .5; }
    .box {
      width: 18px; height: 18px; border-radius: 6px; flex-shrink: 0; outline: none;
      background: var(--glass-2); border: 1px solid var(--glass-border);
      display: flex; align-items: center; justify-content: center; transition: background .15s;
    }
    .box:focus-visible { box-shadow: var(--ring-focus); }
    .box.on { background: var(--accent); border-color: var(--accent); }
    .txt { min-width: 0; }
    .lbl { font-size: 13px; font-weight: 600; color: var(--text-1); line-height: 1.35; }
    .sub { font-size: 11px; font-weight: 500; color: var(--text-3); margin-top: 2px; line-height: 1.4; }
  `],
})
export class CheckboxComponent extends FieldValueAccessor<boolean> {
  readonly label = input<string | null>(null);
  readonly sub = input<string | null>(null);
  readonly disabled = input(false);
  readonly changed = output<boolean>();
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  protected toggle(): void {
    if (this.isDisabled()) return;
    const next = !this.value();
    this.commit(next);
    this.changed.emit(next);
    this.onTouched();
  }
}

export interface ChoiceOption<T = unknown> {
  value: T;
  label: string;
  note?: string;
  count?: number | null;
  tone?: Tone | string;
}

/** Option cards in a grid; the chosen one is accent-tinted with a filled dot. */
@Component({
  selector: 'ea-radio-group',
  standalone: true,
  providers: [provideValueAccessor(() => RadioGroupComponent)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (label()) { <span class="label">{{ label() }}</span> }
    <div role="radiogroup" class="grid" [style.grid-template-columns]="'repeat(' + columns() + ', minmax(0,1fr))'">
      @for (o of options(); track $index) {
        <div class="opt" role="radio" tabindex="0" [attr.aria-checked]="o.value === value()" [class.on]="o.value === value()"
             (click)="pick(o.value)" (keydown.space)="pick(o.value); $event.preventDefault()">
          <div class="dot"><div class="in"></div></div>
          <div class="body">
            <div class="lbl">{{ o.label }}</div>
            @if (o.note) { <div class="note">{{ o.note }}</div> }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; gap: 7px; }
    .label { font-size: 9.5px; font-weight: 700; letter-spacing: 1px; color: var(--text-4); text-transform: uppercase; }
    .grid { display: grid; gap: 6px; }
    .opt {
      display: flex; align-items: flex-start; gap: 10px; padding: 10px 12px; border-radius: var(--r-nav); cursor: pointer;
      background: var(--glass-2); border: 1px solid var(--glass-border); outline: none;
    }
    .opt:focus-visible { box-shadow: var(--ring-focus); }
    .opt.on {
      background: color-mix(in oklab, var(--accent) 12%, transparent);
      border-color: color-mix(in oklab, var(--accent) 28%, transparent);
    }
    .dot {
      width: 16px; height: 16px; border-radius: var(--r-pill); margin-top: 1px; flex-shrink: 0;
      border: 1.5px solid var(--text-4); display: flex; align-items: center; justify-content: center;
    }
    .opt.on .dot { border-color: var(--accent); }
    .in { width: 8px; height: 8px; border-radius: var(--r-pill); background: transparent; }
    .opt.on .in { background: var(--accent); }
    .body { min-width: 0; }
    .lbl { font-size: 12.5px; font-weight: 700; }
    .note { font-size: 10.5px; font-weight: 500; color: var(--text-3); margin-top: 2px; line-height: 1.4; }
  `],
})
export class RadioGroupComponent<T = unknown> extends FieldValueAccessor<T> {
  readonly label = input<string | null>(null);
  readonly options = input<ChoiceOption<T>[]>([]);
  readonly columns = input(2);
  protected pick(v: T): void {
    if (this.cvaDisabled()) return;
    this.commit(v);
    this.onTouched();
  }
}

/** Filter pills with optional tone-coloured counts. Single or multiple selection. */
@Component({
  selector: 'ea-chip-group',
  standalone: true,
  providers: [provideValueAccessor(() => ChipGroupComponent)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (o of options(); track $index) {
      <button type="button" class="chip" [class.on]="isOn(o.value)" [style.--tone]="color(o)" (click)="pick(o.value)">
        <span class="lbl">{{ o.label }}</span>
        @if (o.count != null) { <span class="count">{{ nf(o.count) }}</span> }
      </button>
    }
  `,
  styles: [`
    :host { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .chip {
      display: flex; align-items: center; gap: 8px; padding: 9px 15px; border-radius: var(--r-pill); cursor: pointer;
      background: var(--glass-2); border: 1px solid var(--glass-border); font-family: var(--font);
      transition: background .15s, border-color .15s;
    }
    .chip.on {
      background: color-mix(in oklab, var(--tone) 14%, transparent);
      border-color: color-mix(in oklab, var(--tone) 34%, transparent);
    }
    .lbl { font-size: 12.5px; font-weight: 700; color: var(--text-2); }
    .chip.on .lbl { color: var(--text-1); }
    .count { font-size: 11px; font-weight: 800; color: var(--tone); }
  `],
})
export class ChipGroupComponent<T = unknown> extends FieldValueAccessor<T | T[]> {
  readonly options = input<ChoiceOption<T>[]>([]);
  readonly multiple = input(false);
  protected readonly nf = nf;

  protected color(o: ChoiceOption<T>): string {
    return o.tone ? toneColor(o.tone) : 'var(--text-1)';
  }

  protected isOn(v: T): boolean {
    const cur = this.value();
    return this.multiple() ? ((cur as T[]) || []).includes(v) : cur === v;
  }

  protected pick(v: T): void {
    if (!this.multiple()) {
      this.commit(v);
      return;
    }
    const cur = (this.value() as T[]) || [];
    this.commit(this.isOn(v) ? cur.filter(x => x !== v) : cur.concat([v]));
  }
}

/** Top-bar search pill. */
@Component({
  selector: 'ea-search-field',
  standalone: true,
  imports: [IconComponent],
  providers: [provideValueAccessor(() => SearchFieldComponent)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[style.width]': 'width()'},
  template: `
    <ea-icon name="search" [size]="14" color="var(--text-4)" [stroke]="2.2"/>
    <input [value]="value() ?? ''" [placeholder]="placeholder()" (input)="commit($any($event.target).value)"
           (blur)="onTouched()" [attr.aria-label]="placeholder()"/>
  `,
  styles: [`
    :host {
      display: flex; align-items: center; gap: 8px; padding: 8px 13px; flex-shrink: 0;
      border-radius: var(--r-pill); background: var(--glass); border: 1px solid var(--glass-border);
    }
    :host:focus-within { border-color: color-mix(in oklab, var(--accent) 45%, transparent); box-shadow: var(--ring-focus); }
    input {
      flex: 1; min-width: 0; border: none; outline: none; background: transparent; padding: 0;
      font: 600 12px var(--font); color: var(--text-1);
    }
  `],
})
export class SearchFieldComponent extends FieldValueAccessor<string> {
  readonly placeholder = input('Search');
  readonly width = input<string>('210px');
}
