import { Directive } from '@angular/core';

/**
 * Directive for providing a custom clear-icon.
 * e.g.
 * <ngx-mat-select-search [formControl]="bankFilterCtrl">
 *   <mat-icon selectSearchClear svgIcon="trash"/>
 * </ngx-mat-select-search>
 */
@Directive({
    selector: '[selectSearchClear]',
    standalone: true
})
export class SelectSearchClearDirective {}
