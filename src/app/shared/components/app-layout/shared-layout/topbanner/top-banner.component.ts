import {Component, EventEmitter, Input, Output} from '@angular/core';
import {Location} from '@angular/common';
import {fadeIn} from '../../../../animations/basic-animation';
import {ROUTE_ANIMATIONS_ELEMENTS} from '../../../../animations/router-animation';

@Component({
  selector: 'app-top-banner',
  templateUrl: './top-banner.component.html',
  styleUrls: ['./top-banner.component.scss'],
  animations: [fadeIn],
  standalone: false
})
export class TopBannerComponent {
  @Input() title = '';
  @Input() subtitle = '';
  @Input() addButtonName = 'Create';
  @Input() addOtherButtonName = 'Create';
  @Input() uploadButtonName = '';
  @Input() buttonIcon = 'add';
  @Input() otherButtonIcon = 'add';
  @Input() topBannerClasses = '';
  @Input() useBackButton = true;
  @Input() useRefreshButton = true;
  @Input() useDropdownOnCreate = false;
  @Input() hideAdd = true;
  @Input() hideOtherAdd = true;
  @Input() viewDetails = false;
  @Input() loading = false;
  @Input() addPermission: string[] = [];
  @Input() addOtherPermission: string[] = [];
  @Input() uploadPermission?: string[];
  @Input() showCloseBtn: boolean = false;
  @Output() addClicked = new EventEmitter();
  @Output() addOtherClicked = new EventEmitter();
  @Output() uploadClicked = new EventEmitter();
  @Output() onButtonMenuAction = new EventEmitter();
  @Output() onClosed = new EventEmitter();

  routeAnimationsElements = ROUTE_ANIMATIONS_ELEMENTS;

  constructor(private location: Location) {
  }

  add() {
    this.addClicked.emit();
  }

  addOther() {
    this.addOtherClicked.emit();
  }

  upload() {
    this.uploadClicked.emit();
  }

  buttonMenuAction(event: any) {
    this.onButtonMenuAction.emit(event);
  }

  goBack() {
    this.location.back();
  }

  refresh() {
    location.reload();
  }

  onClickClose() {
    this.onClosed.emit();
  }
}
