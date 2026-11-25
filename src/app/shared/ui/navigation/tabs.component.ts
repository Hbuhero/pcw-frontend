import {ChangeDetectionStrategy, Component, input, output} from '@angular/core';
import {fieldId} from '../forms/field';
export interface TabOption { key:string; label:string; disabled?:boolean; }
@Component({
  selector:'pcw-tabs', standalone:true, changeDetection:ChangeDetectionStrategy.OnPush,
  template:`
    <div role="tablist" [attr.aria-label]="label()">
      @for (tab of options(); track tab.key) {
        <button type="button" role="tab" [id]="tabId(tab.key)" [attr.aria-controls]="panelId(tab.key)"
          [attr.aria-selected]="tab.key === active()" [attr.tabindex]="tab.key === active() ? 0 : -1"
          [disabled]="tab.disabled" (click)="activeChange.emit(tab.key)" (keydown)="navigate($event, tab.key)">{{ tab.label }}</button>
      }
    </div>
  `,
  styles:[`
    :host { display:block; min-width:0; } [role=tablist] { display:flex; gap:8px; overflow:auto; border-bottom:1px solid var(--color-border); }
    button { min-height:44px; padding:10px 16px; border:0; border-bottom:2px solid transparent; background:transparent; color:var(--color-text-secondary); font:500 14px var(--font); white-space:nowrap; cursor:pointer; }
    button[aria-selected=true] { border-color:var(--color-focus); color:var(--color-accent-ink); }
    button:disabled { opacity:.55; cursor:not-allowed; }
  `],
})
export class TabsComponent {
  private readonly id = fieldId();
  readonly options = input<TabOption[]>([]); readonly active = input.required<string>(); readonly label = input('Views'); readonly activeChange = output<string>();
  tabId(key:string):string { return this.id + '-tab-' + key; }
  panelId(key:string):string { return this.id + '-panel-' + key; }
  navigate(event:KeyboardEvent,key:string):void {
    const enabled=this.options().filter(t=>!t.disabled); const index=enabled.findIndex(t=>t.key===key);
    let next=index;
    switch(event.key) {
      case 'ArrowRight': next=(index+1)%enabled.length; break;
      case 'ArrowLeft': next=(index+enabled.length-1)%enabled.length; break;
      case 'Home': next=0; break; case 'End': next=enabled.length-1; break; default:return;
    }
    event.preventDefault(); const tab=enabled[next]; if(!tab)return;
    this.activeChange.emit(tab.key); (event.currentTarget as HTMLElement).parentElement?.querySelector<HTMLElement>('[id="'+this.tabId(tab.key)+'"]')?.focus();
  }
}
