import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'findFirstDefault',
  standalone: false
})
export class FindFirstDefaultPipe implements PipeTransform {

  transform(items: any[] | null): any | null {
    if (!items?.length) return null;
    return items.find(item => item?.isDefault) ?? items[0];
  }

}
