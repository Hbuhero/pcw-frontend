import {LoggingService} from '../../../../services/logging.service';
import { Component, OnInit, HostBinding, EventEmitter, Output, ElementRef, ViewChild, HostListener, ChangeDetectionStrategy, Input } from '@angular/core';
import { AbstractControl, UntypedFormGroup } from '@angular/forms';
import { FieldConfig } from '../field.interface';
@Component({
    selector: 'app-time',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
    @if (field) {
      <div #inputValue class="ea-field" [formGroup]="group">
      @if (field.label) {
        <span class="ea-field-label">{{ field.label }}@if (field | fieldRequired: group) {<span class="req"> *</span>}</span>
      }
        <span class="ea-field-box" [class.error]="!!(field | fieldError: group)" (click)="showPicker = true">
          <input class="ea-field-text" [formControlName]="field.key || null" [placeholder]="field.placeholder || 'HH:MM'" readonly>
          <mat-icon svgIcon="clock" class="trigger" style="width:15px;height:15px;color:var(--text-3)"/>
        </span>
      @if ((field | fieldError: group) || field.hint) {
        <span class="ea-field-note" [class.error]="!!(field | fieldError: group)">
          <span>{{ (field | fieldError: group) || field.hint }}</span>
          @if (field?.showCounter && field.key) {
            <span>{{ group?.get(field.key)?.value?.length || 0 }} / {{ field?.maxLength }}</span>
          }
        </span>
      }
        @if (showPicker) {
          <span class="float">
            <doc-timepicker (close)="showPicker = false" [(ngModel)]="someDate" [ngModelOptions]="{standalone: true}" (ngModelChange)="fieldChange()"></doc-timepicker>
          </span>
        }
      </div>
    }
    `,
    // host: {'class': 'col-md-6'},
    styles: [`
      .trigger { cursor: pointer; }
      .float { position: absolute; z-index: 60; top: 72px; right: 0; animation: riseIn var(--dur-pop) var(--ease-out); }
    `],
    standalone: false
})
export class TimeComponent implements OnInit {
  @Input() field?: FieldConfig;
  @Input() loading = false;
  @Input() group: UntypedFormGroup = new UntypedFormGroup({});
  showPicker = false;

  someDate: Date = new Date();
  @Output() fieldValue = new EventEmitter();
  // @HostBinding('class') rowClass = 'col-md-6';
  @ViewChild('inputValue', { static: true }) inputValue?: ElementRef;

  constructor() {

  }

  // @HostListener('document:click', ['$event.target'])
  // public onClick(target: any) {
  //   const clickedInside = this.inputValue?.nativeElement.contains(target);
  //   if (!clickedInside) {
  //     this.showPicker = false;
  //   }
  // }

  ngOnInit() {

    try {
      if (this.field?.key) {
        const hh = + this.group.controls[this.field.key]?.value?.split(':')[0] || 12;
        const mm = +this.group.controls[this.field.key]?.value?.split(':')[1] || 0;

        this.someDate.setHours(hh);
        this.someDate.setMinutes(mm);
      } else {
        this.someDate.setHours(12);
        this.someDate.setMinutes(0);
      }

    } catch (error) {
      LoggingService.error(error);
    }
    //  this.rowClass = this.field.rowClass === 'large' ? 'col-md-12' : 'col-md-6';
  }

  fieldChange() {
    const object: any = {};
    const value = this.prependZero(this.someDate.getHours()) + ':' + String('00' + (this.someDate.getMinutes() - this.someDate.getMinutes() % 5)).slice(-2);
    if (this.field?.key) this.group.controls[this.field.key].setValue(value);
    this.fieldValue.emit({ value, field: this.field, object });
  }

  prependZero(number: number) {
    if (number < 9)
      return "0" + number;
    else
      return number;
  }
}
