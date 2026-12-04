import {Pipe, PipeTransform} from '@angular/core';

@Pipe({
  name: 'camelCaseSpace',
  standalone: false
})
export class CamelCaseSpacePipe implements PipeTransform {

  transform(value: string | any, ...args: unknown[]): string {
    return value.replace(/([A-Z])/g, ' $1').trim().toString();
  }

}
