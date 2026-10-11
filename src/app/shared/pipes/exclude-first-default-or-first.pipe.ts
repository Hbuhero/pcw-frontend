import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'excludeFirstDefaultOrFirst',
  standalone: false
})
export class ExcludeFirstDefaultOrFirstPipe implements PipeTransform {

  transform(items: any[] | null): any[] {
    if (!items?.length) return [];
    const firstDefaultIndex = items.findIndex(item => item?.isDefault);
    if (firstDefaultIndex >= 0) {
      return items.filter((_, idx) => idx !== firstDefaultIndex);
    }
    return items.slice(1);
  }

}
