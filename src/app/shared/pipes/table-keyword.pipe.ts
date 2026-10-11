import {Pipe, PipeTransform} from '@angular/core';

@Pipe({
  name: 'tableKeyword',
  standalone: false
})
export class TableKeywordPipe implements PipeTransform {

  transform(value: any, keyword: string): string | number | any {
    const keys = keyword?.includes('.') ? keyword?.split('.'):[keyword];
    for (let k of keys) {
      value = value[k];
      if (value === null || typeof value === 'undefined') {
        value = null;
        break;
      }
    }
    return value;
  }

}
