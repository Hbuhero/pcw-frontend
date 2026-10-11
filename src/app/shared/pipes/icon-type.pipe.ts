import {Pipe, PipeTransform} from '@angular/core';
import {ALIASES, ICONS, LUCIDE} from '../ui/core/icon.component';

/** How ea-icon will draw a name: the kit set, Lucide, a legacy alias, or nothing. */
@Pipe({
  name: 'iconType',
  standalone: false
})
export class IconTypePipe implements PipeTransform {
  transform(icon: string): 'KIT' | 'LUCIDE' | 'ALIAS' | 'NONE' {
    if (!icon) return 'NONE';
    if (ICONS[icon]) return 'KIT';
    if (LUCIDE[icon]) return 'LUCIDE';
    return ALIASES[icon] ? 'ALIAS' : 'NONE';
  }
}
