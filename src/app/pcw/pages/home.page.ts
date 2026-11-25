import {ChangeDetectionStrategy,Component,inject} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {NoDataComponent} from '../../shared/ui/feedback/feedback.components';
@Component({
  selector:'pcw-route-ready',standalone:true,imports:[NoDataComponent],changeDetection:ChangeDetectionStrategy.OnPush,
  template:`<p class="intro">{{ description }}</p><ea-no-data icon="file" kicker="IMPLEMENTATION FOUNDATION"
    title="This workspace is not connected yet" body="The application shell is ready. Feature screens and data integration are still to come. No live records or totals are shown."/>`,
  styles:[`:host { display:block; } .intro { margin:0 0 24px; font-size:14px; color:var(--color-text-secondary); }`],
})
export class HomePage { protected readonly description=inject(ActivatedRoute).snapshot.data['description'] || 'Manage construction work with a clear record of equipment, work and money.'; }
