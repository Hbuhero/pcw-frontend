import {ChangeDetectionStrategy,Component,input} from '@angular/core';
@Component({
  selector:'pcw-workspace-layout',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,
  template:`<div class="layout" [class.summary]="hasSummary()"><div class="content"><ng-content/></div>
    @if(hasSummary()) { <aside><ng-content select="[summary]"/></aside> }</div><div class="footer"><ng-content select="[footer]"/></div>`,
  styles:[`
    :host { display:block; container-type:inline-size; min-width:0; } .layout { display:grid; grid-template-columns:minmax(0,1fr); gap:24px; }
    .content,aside { min-width:0; } .footer { margin-top:24px; }
    @container(min-width:1040px) { .layout.summary { grid-template-columns:minmax(640px,1fr) 320px; } }
  `],
})
export class WorkspaceLayoutComponent { readonly hasSummary=input(false); }
