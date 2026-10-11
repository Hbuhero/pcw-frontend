import { Pipe, PipeTransform } from '@angular/core';
import {ActionButton} from "../../common/interfaces/global-interfaces";

@Pipe({
    name: 'showOtherButtons',
    standalone: false
})
export class ShowOtherButtonsPipe implements PipeTransform {

  transform(items: ActionButton[], value: any): any {
    let show = false;
    items.forEach(item => {
      if (value.hasOwnProperty('actionButtons')) {
        if (value.actionButtons.hasOwnProperty(item.id)) {
          if (value.actionButtons[item.id]) {
            show = true;
          }
        } else {
          show = true;
        }
      } else {
        show = true;
      }
    });
    return show;
  }

}
