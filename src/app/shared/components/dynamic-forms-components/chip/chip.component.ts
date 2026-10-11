import {Component, Input, OnInit} from '@angular/core';
import {FormGroup} from '@angular/forms';
import {FieldConfig} from '../field.interface';
import {isObservable, Observable, Subscription} from "rxjs";

@Component({
    selector: 'app-chip',
    styles: [`
      .ea-chip-list .mat-mdc-chip-option {
        --mdc-chip-container-height: 34px;
        background: var(--glass-2) !important; border: 1px solid var(--glass-border); border-radius: var(--r-pill) !important;
      }
      .ea-chip-list .mat-mdc-chip-option.mat-mdc-chip-selected {
        background: color-mix(in oklab, var(--accent) 14%, transparent) !important;
        border-color: color-mix(in oklab, var(--accent) 34%, transparent);
      }
    `],
    template: `
    <div class="ea-field" [formGroup]="group">
      @if (field?.label) { <span class="ea-field-label">{{ field.label }}</span> }
      <mat-chip-listbox class="ea-chip-list" [attr.aria-label]="field?.label" [formControlName]="field.key">
        @for (item of options; track item) {
          <mat-chip-option [value]="item?.value">{{ item?.name }}</mat-chip-option>
        }
      </mat-chip-listbox>
      @if ((field | fieldError: group) || field?.hint) {
        <span class="ea-field-note" [class.error]="!!(field | fieldError: group)">{{ (field | fieldError: group) || field.hint }}</span>
      }
    </div>
    `,
    standalone: false
})
export class ChipComponent implements OnInit {
  field: FieldConfig;
  group: FormGroup;
  options: any[] = [];
  sub = new Subscription();

  constructor() {
  }

  ngOnInit() {
    if (this.field?.options) this.setItems(this.field.options);
  }

  async setItems(options: any[] | Observable<any[]>) {
    if (isObservable(options)) this.sub.add(options?.subscribe(x => this.setItems(x)));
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
