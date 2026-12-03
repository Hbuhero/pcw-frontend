import {ChangeDetectionStrategy, Component, input, output, TemplateRef} from '@angular/core';
import {NgTemplateOutlet} from '@angular/common';
import {fieldId} from '../forms/field';
export interface AccordionItem { uid:string; title:string; summary?:string; }
@Component({
  selector:'pcw-work-item-accordion', standalone:true, imports:[NgTemplateOutlet], changeDetection:ChangeDetectionStrategy.OnPush,
  template:`
    @for (item of items(); track item.uid) {
      <section>
        <h3><button type="button" [id]="id + '-heading-' + item.uid" [attr.aria-expanded]="expandedUid() === item.uid"
          [attr.aria-controls]="id + '-content-' + item.uid" (click)="expandedUidChange.emit(expandedUid() === item.uid ? null : item.uid)">
          <span>{{ item.title }} @if (item.summary) { <small>{{ item.summary }}</small> }</span><span aria-hidden="true">{{ expandedUid() === item.uid ? '−' : '+' }}</span>
        </button></h3>
        <div role="region" [id]="id + '-content-' + item.uid" [attr.aria-labelledby]="id + '-heading-' + item.uid"
          [hidden]="expandedUid() !== item.uid" class="content">
          <ng-container [ngTemplateOutlet]="contentTemplate()" [ngTemplateOutletContext]="{$implicit:item}"/>
        </div>
      </section>
    }
  `,
  styles:[`
    :host { display:block; border:1px solid var(--color-border); border-radius:12px; overflow:hidden; background:var(--color-surface); }
    section + section { border-top:1px solid var(--color-border); } h3 { margin:0; }
    button { display:flex; justify-content:space-between; align-items:center; gap:16px; width:100%; text-align:left; min-height:56px; padding:16px; border:0; background:var(--color-surface); color:var(--color-text); font:500 14px var(--font); cursor:pointer; }
    small { display:block; margin-top:4px; color:var(--color-text-secondary); font-size:12px; font-weight:400; }
    .content { padding:0 16px 16px; } .content[hidden] { display:none; }
  `],
})
export class WorkItemAccordionComponent {
  protected readonly id=fieldId(); readonly items=input<AccordionItem[]>([]); readonly expandedUid=input<string | null>(null);
  readonly expandedUidChange=output<string | null>(); readonly contentTemplate=input<TemplateRef<unknown> | null>(null);
}
