import {Component, inject, Input} from '@angular/core';
import {ActionButton} from '../../../interfaces/data.interfaces';
import {NotificationService} from '../../../../services/notification.service';

/**
 * Per-row actions for data tables (replaces the template's action-buttons). Plain buttons render
 * as small glass pills (icon-only ones as round IconButtons); a button with children opens a
 * drawer-glass menu. confirmFirst asks through the kit ConfirmationDialog.
 */
@Component({
  selector: 'app-row-actions',
  standalone: false,
  template: `
    @for (button of actionButtons; track $index) {
      @if (isShown(button)) {
        <ng-container *ngxPermissionsOnly="button.permissions ?? ['NO_PERMISSION']">
          @if (loadingBtnAction[data?.uid]) {
            <app-loader [inline]="true" [message]="button.loadingMessage || null" class="loader"/>
          } @else if (!button.buttons?.length) {
            <ng-container [ngTemplateOutlet]="btnTpl" [ngTemplateOutletContext]="{$implicit: button}"/>
          } @else {
            <span [matMenuTriggerFor]="menu" (click)="$event.stopPropagation()">
              <ng-container [ngTemplateOutlet]="btnTpl" [ngTemplateOutletContext]="{$implicit: button, menu: true}"/>
            </span>
            <mat-menu #menu="matMenu">
              @for (child of button.buttons; track $index) {
                @if (isShown(child)) {
                  <button mat-menu-item type="button" [disabled]="child.disabled" (click)="action(child, $event)">
                    @if (child.icon) { <mat-icon [svgIcon]="child.icon" style="width:15px;height:15px;color:var(--text-3)"/> }
                    <span>{{ child.label }}</span>
                  </button>
                }
              }
            </mat-menu>
          }
        </ng-container>
      }
    }
    <ng-template #btnTpl let-b let-menu="menu">
      @if (!b.label || b.type === 'icon' || b.type === 'mini-icon' || b.type === 'fab' || b.type === 'mini-fab') {
        <button mat-icon-button type="button" class="compact" [attr.aria-label]="b.toolTip || b.label || ''" [matTooltip]="b.toolTip || b.label || ''" [disabled]="b.disabled" (click)="!menu && action(b, $event)"><mat-icon [svgIcon]="b.icon || (menu ? 'more' : 'chevronRight')"/></button>
      } @else {
        @if (b.class?.includes('primary')) {
          <button mat-flat-button type="button" class="compact" [attr.title]="b.toolTip || b.label" (click)="!menu && action(b, $event)" [disabled]="b.disabled">@if (b.icon) { <mat-icon [svgIcon]="b.icon"/> }<span [innerHTML]="b.label"></span></button>
        } @else {
          <button mat-button type="button" class="compact" [attr.title]="b.toolTip || b.label" (click)="!menu && action(b, $event)" [disabled]="b.disabled">@if (b.icon) { <mat-icon [svgIcon]="b.icon"/> }<span [innerHTML]="b.label"></span></button>
        }
      }
    </ng-template>
  `,
  styles: [`
    :host { display: inline-flex; align-items: center; justify-content: flex-end; gap: 6px; flex-wrap: wrap; }
    .loader { min-width: 80px; }
  `],
})
export class RowActionsComponent {
  @Input() actionButtons: ActionButton[] = [];
  @Input() data: any = undefined;
  @Input() model: any = undefined;
  @Input() loadingBtnAction: {[itemId: string]: boolean} = {};
  private readonly notificationService = inject(NotificationService);

  protected isShown(b: ActionButton): boolean {
    if (b.hide || b.visible === false) return false;
    if (b.hideFunction && this.model && b.hideFunction(this.model)) return false;
    return !(b.showFunction && this.model && !b.showFunction(this.model));
  }

  protected async action(btn: ActionButton, e?: Event): Promise<void> {
    e?.stopPropagation();
    if (btn.disabled) return;
    if (btn.confirmFirst) {
      const r = await this.notificationService.confirmation({title: btn.confirmMessage ?? 'Continue with this action?', message: btn.label});
      if (r.dismiss) return;
    }
    btn.callBack?.(btn?.data ?? this.data);
  }
}
