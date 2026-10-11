import {Component, Input, OnInit} from '@angular/core';
import {FieldConfig} from "../field.interface";
import {UntypedFormGroup} from "@angular/forms";
import {ContentChange} from "ngx-quill";

@Component({
    selector: 'app-text-editor',
    template: `
    @if (field) {
      <div class="ea-field" [formGroup]="group">
        @if (field.label) {
          <span class="ea-field-label">{{ field.label }}@if (field | fieldRequired: group) {<span class="req"> *</span>}</span>
        }
        <quill-editor (onContentChanged)="changed($event)" [styles]="editorStyle" style="display: block"
                      [placeholder]="field.placeholder || ''"
                      [formControlName]="field.key || null"></quill-editor>
        @if ((field | fieldError: group) || field.hint || field.maxLength) {
          <span class="ea-field-note" [class.error]="!!(field | fieldError: group) || (field.maxLength && characterCount > field.maxLength)">
            <span>{{ (field | fieldError: group) || field.hint }}</span>
            @if (field.maxLength) { <span>{{ characterCount }} / {{ field.maxLength }} characters</span> }
          </span>
        }
      </div>
    }
    `,
    standalone: false
})
export class TextEditorComponent implements OnInit {

  @Input() field?: FieldConfig;

  @Input() group: UntypedFormGroup = new UntypedFormGroup({});

  editorStyle: any;

  characterCount: number = 0;

  constructor() {
  }

  ngOnInit(): void {
    this.editorStyle = {
      height: this.field.textEditorHeight || '150px',
    };
  }

  changed(event: ContentChange) {
    this.characterCount = event.text.length - 1;

    if (!!this.field.maxLength) {
      const text = event.editor.getText().trim();
      this.characterCount = text.length;

      if (this.characterCount > this.field.maxLength) {
        // Truncate the content to the max limit
        const delta = event.editor.getContents();
        const truncated = delta.slice(0, this.field.maxLength);
        event.editor.setContents(truncated);

        // Update the content length after truncation
        this.characterCount = this.field.maxLength;
      }
    }
  }
}
