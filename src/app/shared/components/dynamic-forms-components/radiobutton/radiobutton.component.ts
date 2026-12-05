import {Component, EventEmitter, OnInit, Output} from '@angular/core';
import {FormGroup} from '@angular/forms';
import {FieldConfig} from '../field.interface';
import {isObservable, Observable, Subscription} from "rxjs";

@Component({
    selector: 'app-radiobutton',
    styles: [`
      /* Control height, side by side while each option gets 140px: a choice, not a card. */
      .ea-choice-row { display:grid; grid-template-columns:repeat(auto-fit,minmax(140px,1fr)); }
      .ea-radio-card { justify-content:flex-start; min-height:44px; padding:10px 14px; border-radius:var(--radius-control); text-align:left; font-size:14px; font-weight:600; }
      .ea-radio-card.on { background:var(--color-accent-soft); border-color:var(--color-focus); color:var(--color-text); }
      .ea-radio-card:focus-visible { outline:2px solid var(--color-focus); outline-offset:2px; }
      .dot { width: 14px; height: 14px; border-radius: var(--r-pill); border: 1.5px solid var(--text-4); display: inline-flex; align-items: center; justify-content: center; }
      .dot.on { border-color: var(--accent); }
      .dot.on::after { content: ''; width: 6px; height: 6px; border-radius: var(--r-pill); background: var(--accent); }
    `],
    template: `
    <div class="ea-field" [formGroup]="group">
      @if (field?.label) { <span class="ea-field-label">{{ field.label }}</span> }
      <div class="ea-choice-row" role="radiogroup" [attr.aria-label]="field?.label">
        @for (item of options; track item) {
          @let on = group.get(field.key)?.value === item?.value;
          <button type="button" role="radio" class="ea-choice ea-radio-card" [class.on]="on" [attr.aria-checked]="on"
                  [class.disabled]="item?.disabled" [disabled]="item?.disabled"
                  (click)="group.get(field.key)?.setValue(item?.value); group.get(field.key)?.markAsDirty(); selectionChange({value: item?.value})">
            <span class="dot" [class.on]="on"></span>{{ item?.name }}
          </button>
        }
      </div>
      @if ((field | fieldError: group) || field?.hint) {
        <span class="ea-field-note" [class.error]="!!(field | fieldError: group)">{{ (field | fieldError: group) || field.hint }}</span>
      }
    </div>
    `,
    standalone: false
})
export class RadiobuttonComponent implements OnInit {
  field: FieldConfig;
  group: FormGroup;
  options: any[] = [];
  sub = new Subscription();
  @Output() selectedValue = new EventEmitter();


  constructor() {
  }

  ngOnInit() {
    if (this.field?.options) this.setItems(this.field?.options);
  }

  selectionChange(event) {
    this.options = this.options.concat([]); // dectect changes
    const object = this.options.find(element => element.value === event.value);
    this.selectedValue.emit({value: event.value, field: this.field, object});
  }


  async setItems(options: any[] | Observable<any[]>) {
    if (isObservable(options)) this.sub?.add(options?.subscribe(x => this.setItems(x)));
    else this.options = this.getModifiedOptions(options);
    this.field.options = this.options;
  }

  getModifiedOptions(options = []) {
    const x = this.field;
    if (x?.mapFunction) options = options.map(i => x.mapFunction(i));
    const s = x?.sortField ?? 'name';
    const isDESC = x?.sortDirection === 'DESC';
    const compare = (a, b) =>
      isDESC ? b?.[s].localeCompare(a?.[s]) : a?.[s]?.localeCompare(b?.[s]);
    if (options?.[0]?.hasOwnProperty(s)) options = options.sort((a, b) => compare(a, b));
    return options;
  }

}
