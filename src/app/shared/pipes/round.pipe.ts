import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
    name: 'round',
    standalone: false
})
export class RoundPipe implements PipeTransform {
  transform( n?: number, x:number = 1): number {
    return n? Math.ceil(n/x)*x : 0;  
  }
}
