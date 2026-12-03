import {DatePipe, DecimalPipe, NgTemplateOutlet} from '@angular/common';
import {ChangeDetectionStrategy, Component, contentChild, input, output, TemplateRef} from '@angular/core';
import {NgxPermissionsModule} from 'ngx-permissions';

/**
 * NCC's label/value pair for detail views. Project an <ng-template> for a custom value.
 * `action` adds a link-style button on the label row, shown only with `actionPermissions`.
 * Blank values read "Not set" (NCC's valueChecker pipe showed "N/A").
 */
@Component({
  selector: 'view-details-item',
  standalone: true,
  imports: [DatePipe, DecimalPipe, NgTemplateOutlet, NgxPermissionsModule],
  templateUrl: './view-details-item.component.html',
  styleUrl: './view-details-item.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {'[class.rows]': 'useRows()', '[class.bordered]': 'hasBorder()'},
})
export class ViewDetailsItemComponent {
  readonly key = input('');
  readonly value = input<unknown>(null);
  readonly action = input<string | null>(null);
  readonly actionPermissions = input<string[]>([]);
  readonly valueType = input<'text' | 'number' | 'html' | 'date' | string>('text');
  readonly otherClasses = input('');
  readonly hasBorder = input(false);
  readonly useRows = input(false);
  readonly actionClicked = output<void>();
  protected readonly customView = contentChild(TemplateRef);

  protected blank(v: unknown): boolean {
    return v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length);
  }
}
