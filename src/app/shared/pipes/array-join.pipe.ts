import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'arrayJoin' })
export class ArrayJoinPipe implements PipeTransform {
    transform(value: any[], separator = ', '): string {
        if (!value) return '';
        return Array.isArray(value) ? value.join(separator) : value;
    }
}
