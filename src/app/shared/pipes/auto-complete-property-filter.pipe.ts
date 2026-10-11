import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'autocompletePropertyFilter'
})
export class AutoCompletePropertyFilterPipe implements PipeTransform {
  transform(items: any[], searchTerm: string, labelKey?: string): any { 
    if (!items || !searchTerm) {
      return items;
    }

    return items.filter(
      item =>
        item[labelKey || 'name']
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) === true
    );
  }
}
