import {AfterViewInit, Component, inject, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {FormGroup} from '@angular/forms';
import {FieldConfig} from '../field.interface';
import {COMMA, ENTER} from "@angular/cdk/keycodes";
import {LiveAnnouncer} from "@angular/cdk/a11y";
import {MatChipEditedEvent, MatChipInputEvent} from "@angular/material/chips";
import {Subscription} from "rxjs";
import {first} from "rxjs/operators";

@Component({
    selector: 'app-input-chip',
    template: `
    <div class="ea-field" [formGroup]="group">
      @if (field.label) {
        <span class="ea-field-label">{{ field.label }}@if (field | fieldRequired: group) {<span class="req"> *</span>}</span>
      }
      <span class="ea-field-box wrap" [class.error]="!!(field | fieldError: group)">
        <mat-chip-grid #chipGrid class="chip-grid">
          @for (chip of chips; track chip) {
            <mat-chip-row (edited)="edit(chip, $event)" (removed)="remove(chip)"
                          [aria-description]="'press enter to edit ' + chip.name" [editable]="true">
              {{ chip.name }}
              <button [attr.aria-label]="'remove ' + chip.name" matChipRemove>
                <mat-icon svgIcon="close" style="width:12px;height:12px;color:var(--text-3)"/>
              </button>
            </mat-chip-row>
          }
          <input #chipInput
                 class="ea-field-text"
                 (matChipInputTokenEnd)="add($event)"
                 [formControlName]="field.key"
                 [matChipInputAddOnBlur]="addOnBlur"
                 [matChipInputFor]="chipGrid"
                 [matChipInputSeparatorKeyCodes]="separatorKeysCodes"
                 [placeholder]="field.placeholder || 'Type and press Enter'"
                 [type]="field.inputType"/>
        </mat-chip-grid>
      </span>
      @if ((field | fieldError: group) || field.hint) {
        <span class="ea-field-note" [class.error]="!!(field | fieldError: group)">{{ (field | fieldError: group) || field.hint }}</span>
      }
    </div>
    `,
    styles: [`.chip-grid { width: 100%; } .chip-grid .ea-field-text { min-width: 120px; }`],
    standalone: false
})
export class InputChipComponent implements OnInit, OnDestroy, AfterViewInit {
  field: FieldConfig;
  group: FormGroup;
  addOnBlur = true;
  readonly separatorKeysCodes = [ENTER, COMMA] as const;
  chips: Chip[] = [];
  announcer = inject(LiveAnnouncer);
  sub = new Subscription();
  @ViewChild('chipInput') chipInput: any;

  constructor() {
  }

  ngOnInit() {
    const valueM: any = JSON.parse(this.group.controls[this.field.key].value);
    if (Array.isArray(valueM)) {
      this.chips = valueM;
      this.group.controls[this.field.key].setValue(valueM);
    }
  }

  ngAfterViewInit() {
    this.sub.add(
      this.group.controls[this.field.key].valueChanges.pipe(
        first()  // Use the last operator to get the last emitted value
      ).subscribe((formValue) => {
        if (Array.isArray(formValue)) {
          (formValue || []).forEach(x => {
            this.pusher(x);
          });
        }
        setTimeout(() => {
          this.clearChipInput();
        });
      })
    );
  }

  pusher(value) {
    const availableIndex = this.chips.findIndex(m => m?.name === value);
    if (availableIndex === -1 && typeof value != 'object') this.chips.push({name: value});
  }


  ngOnDestroy() {
    this.sub.unsubscribe();
  }

  add(event: MatChipInputEvent): void {
    const value = (event.value || '').trim();// Add our chip
    if (value) this.chips.push({name: value});
    this.setFormValue();
    event.chipInput!.clear();
  }

  remove(chip: Chip): void {
    const index = this.chips.findIndex(x => x?.name === chip?.name);
    if (index >= 0) {
      this.chips.splice(index, 1);
      this.announcer.announce(`Removed ${chip}`);
    }
  }

  edit(chip: Chip, event: MatChipEditedEvent) {
    const value = event.value.trim();
    // Remove chip if it no longer has a name
    if (!value) {
      this.remove(chip);
      return;
    }
    // Edit existing chip
    const index = this.chips.findIndex(x => x?.name === chip?.name);
    if (index != -1) this.chips[index].name = value;
  }

  setFormValue() {
    this.chips = this.chips.filter(y => y?.name);
    this.group.controls[this.field.key].setValue(this.chips);
  }

  clearChipInput(): void {
    if (this.chipInput) {
      this.chipInput.nativeElement.value = '';
    }
  }
}

export interface Chip {
  name: string;

  [kwy: string]: any;
}
