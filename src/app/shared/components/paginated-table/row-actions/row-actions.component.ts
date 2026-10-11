import {Component, inject, Input} from '@angular/core';
import {ActionButton} from '../../../../common/interfaces/data.interfaces';
import {NotificationService} from '../../../../services/notification.service';

/**
 * Per-row actions for data tables (replaces the template's action-buttons). Plain buttons render
 * as small glass pills (icon-only ones as round IconButtons); a button with children opens a
 * drawer-glass menu. confirmFirst asks through the kit ConfirmationDialog.
 */
@Component({
  selector: 'ea-row-actions',
  standalone: false,
  template: `
    @for (button of actionButtons; track $index) {
      @if (isShown(button)) {
        <ng-container *ngxPermissionsOnly="button.permissions ?? ['NO_PERMISSION']">
          @if (loadingBtnAction[data?.uid]) {
            <ea-loader [label]="button.loadingMessage || null" class="loader"/>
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
                    @if (child.icon) { <ea-icon [name]="child.icon" [size]="15" color="var(--text-3)" [stroke]="2.2"/> }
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
        <ea-icon-button [icon]="b.icon || (menu ? 'more' : 'chevronRight')" [size]="30" [iconSize]="14" [stroke]="2.2"
                        [label]="b.toolTip || b.label || ''" [disabled]="b.disabled"
                        (pressed)="!menu && action(b, $event)"/>
      } @else {
        <ea-button size="xs" [variant]="b.class?.includes('primary') ? 'primary' : 'ghost'" [icon]="b.icon || null"
                   [disabled]="b.disabled" [attr.title]="b.toolTip || b.label"
                   (pressed)="!menu && action(b, $event)"><span [innerHTML]="b.label"></span></ea-button>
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
