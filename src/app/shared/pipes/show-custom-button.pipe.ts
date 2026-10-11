import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
    name: 'showCustomButton',
    standalone: false
})
export class ShowCustomButtonPipe implements PipeTransform {

  transform(value: any, property: string): any {
    const show = true;
    if (value.hasOwnProperty('customActions')) {
      if (value.customActions.hasOwnProperty(property)) {
        return value.customActions[property];
      }
    }
    return show;
  }

}
