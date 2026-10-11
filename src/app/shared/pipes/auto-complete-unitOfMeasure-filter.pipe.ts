
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'autocompleteUnitOfMeasureFilter'
})
export class AutoCompleteUnitOfMeasureFilterPipe implements PipeTransform {
  transform(items: any[], searchTerm: string, labelKey?: string): any { 
    if (!items || !searchTerm) {
      return items;
    }

    return items.filter(
      item =>
        item[labelKey || 'unitOfMeasure']
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) === true
    );
  }
}
