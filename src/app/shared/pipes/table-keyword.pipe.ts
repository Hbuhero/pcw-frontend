import {Pipe, PipeTransform} from '@angular/core';

export function tableKeywordValue(value: any, keyword: string): any {
  const keys = keyword?.includes('.') ? keyword.split('.') : [keyword];
  for (const key of keys) {
    if (value == null) return null;
    value = value[key];
  }
  return value ?? null;
}

@Pipe({
  name: 'tableKeyword',
  standalone: false
})
export class TableKeywordPipe implements PipeTransform {

  transform(value: any, keyword: string): string | number | any {
    return tableKeywordValue(value, keyword);
  }

}
