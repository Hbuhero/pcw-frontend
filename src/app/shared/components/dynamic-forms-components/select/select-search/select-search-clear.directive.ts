import { Directive } from '@angular/core';

/**
 * Directive for providing a custom clear-icon.
 * e.g.
 * <ngx-mat-select-search [formControl]="bankFilterCtrl">
 *   <ea-icon selectSearchClear name="trash"/>
 * </ngx-mat-select-search>
 */
@Directive({
    selector: '[selectSearchClear]',
    standalone: false
})
export class SelectSearchClearDirective {}
