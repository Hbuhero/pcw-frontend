import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'sanitize',
  standalone: false
})
export class SanitizePipe implements PipeTransform {

  transform(text: string | null | undefined): string {
    if (!text) {
      return '';
    }

    return text.replace(/&nbsp;/g, ' ');
  }

}
