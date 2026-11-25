import {ChangeDetectionStrategy, Component, input, output} from '@angular/core';
export interface ValidationIssue { key:string; message:string; }
@Component({
  selector:'pcw-validation-summary', standalone:true, changeDetection:ChangeDetectionStrategy.OnPush,
  template:`@if (issues().length) {
    <div role="alert"><h3>Review {{ issues().length }} {{ issues().length === 1 ? 'field' : 'fields' }}</h3>
      <ul>@for (issue of issues(); track issue.key) { <li><button type="button" (click)="focusField.emit(issue.key)">{{ issue.message }}</button></li> }</ul>
    </div>
  }`,
  styles:[`
    :host { display:block; } div { padding:16px; border:1px solid var(--color-danger); border-radius:8px; background:var(--color-danger-soft); color:var(--color-danger); }
    h3 { margin:0; font-size:14px; font-weight:600; } ul { margin:8px 0 0; padding-left:20px; }
    button { min-height:44px; text-align:left; padding:8px 0; border:0; background:transparent; color:inherit; text-decoration:underline; font:400 14px var(--font); cursor:pointer; }
  `],
})
export class ValidationSummaryComponent {
  readonly issues=input<ValidationIssue[]>([]); readonly focusField=output<string>();
}
export function focusFormField(form:HTMLElement,key:string):void {
  const owner=Array.from(form.querySelectorAll<HTMLElement>('[data-field]')).find(el=>el.dataset['field']===key);
  owner?.querySelector<HTMLElement>('input:not([type=hidden]),select,textarea,button')?.focus();
}
export function focusFirstInvalid(form:HTMLElement):void {
  requestAnimationFrame(()=>form.querySelector<HTMLElement>('[aria-invalid=true]:not(:disabled)')?.focus());
}
