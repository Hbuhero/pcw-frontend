import {Component, EventEmitter, Input, Output} from '@angular/core';
import {formSize, ROUTE_ANIMATIONS_ELEMENTS, tableSize} from '../../../animations/router-animation';

/**
 * A page: the top banner (title, back/refresh, add buttons), then a primary panel and an optional
 * secondary panel that slides in beside it (`viewDetails`). Content goes in by slot:
 * `<div ngProjectAs="primary-panel">`, `secondary-panel`, `summary`, `moreActions`.
 */
@Component({
  selector: 'app-shared-layout',
  templateUrl: './shared-layout.component.html',
  styleUrls: ['./shared-layout.component.scss'],
  animations: [formSize, tableSize],
  standalone: false
})
export class SharedLayoutComponent {
  @Input() Analysis = '';
  @Input() addButtonName = 'Create';
  @Input() addOtherButtonName = 'Create';
  @Input() uploadButtonName = '';
  @Input() buttonIcon = 'add';
  @Input() otherButtonIcon = 'add';
  @Input() subtitle = '';
  @Input() loading = false;
  @Input() useBackButton = true;
  @Input() topBannerClasses: string;
  @Input() formTitle = '';
  @Input() addPermission: string[] = [];
  @Input() addOtherPermission: string[] = [];
  @Input() uploadPermission?: string[];
  @Input() helpText = '';
  @Input() showHelp = true;
  @Input() menus = [];
  @Input() dropMenuOnCreate: any[] = [];
  @Input() useDropdownOnCreate?: any;
  @Input() useRefreshButton = true;
  @Input() secondaryWithStyle?: boolean = true;

  @Input() viewDetails = false;
  @Input() hideAdd = false;
  @Input() hideOtherAdd = false;
  @Input() smallForm = true;
  @Input() hideBreadcrumb = false;

  @Output() addItem = new EventEmitter();
  @Output() addOtherItem = new EventEmitter();
  @Output() uploadItem = new EventEmitter();
  @Output() closeDetails = new EventEmitter();
  @Output() buttonMenuAction = new EventEmitter();
  @Input() animationSize: 'eighty' | 'sixty' | 'largeForm' | 'full' = 'full';
  @Input() image: any;
  routeAnimationsElements = ROUTE_ANIMATIONS_ELEMENTS;

  closeForm() {
    this.closeDetails.emit();
  }

  onButtonMenuAction($event) {
    this.buttonMenuAction.emit($event);
  }
}
