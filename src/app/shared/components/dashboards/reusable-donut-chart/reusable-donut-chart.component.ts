import {LoggingService} from '../../../../services/logging.service';
import {
  Component,
  Input,
  OnInit,
  OnDestroy,
  ChangeDetectionStrategy,
  inject,
  ViewChild,
  ElementRef,
  Output,
  EventEmitter,
  AfterViewInit,
  NgZone,
} from '@angular/core';
import { Observable, Subscription, from, isObservable } from 'rxjs';
import { first } from 'rxjs/operators';
import { DocumentNode } from '@apollo/client/core';
import { Store } from '@ngrx/store';
import _ from 'lodash';
import { GraphqlService } from '../../../../services/graphql.service';

// ApexCharts
import ApexCharts from 'apexcharts';
import { Router } from '@angular/router';
import {eaApex, eaSeriesColors} from '../../../helpers/ea-chart';

export interface ChartItem {
  data?: string;
  key?: string;
  value?: number;
  extraClasses?: string;
}

@Component({
  selector: 'app-reusable-donut-chart',
  standalone: false,
  templateUrl: './reusable-donut-chart.component.html',
  styleUrls: ['./reusable-donut-chart.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReusableDonutChartComponent implements OnInit, AfterViewInit, OnDestroy {
  private store = inject(Store);
  private graphService = inject(GraphqlService);

  @ViewChild('chartContainer', { static: true }) chartContainer!: ElementRef<HTMLDivElement>;
  @Output() exportRequested = new EventEmitter<'png' | 'svg'>();

  /* ------------------- INPUTS ------------------- */
  @Input() queryAction?: any;
  @Input() dataSelector?: (state: any) => any;
  @Input() queryFn?: (() => Observable<any>) | Promise<any> | Observable<any>;
  @Input() query?: DocumentNode;
  @Input() queryVariables?: any = {};
  @Input() queryKey: string = 'items';
  @Input() fetchPolicy: 'cache-first' | 'network-only' = 'network-only';

  @Input() title = 'Chart Title';

  @Input() chartItems?: ChartItem[];
  @Input() labelKey?: string;
  @Input() valueKey?: string;

  @Input() roles: string[] = [];
  @Input() entity?: string;
  @Input() permission?: string;
  @Input() chartTitle = 'Fantastic Donut Chart';

   @Input() path: string[];

    @Output() cardClick = new EventEmitter<void>();


  route = inject(Router);

  /* ------------------- STATE ------------------- */
  loading = false;
  error = '';
  private dataSub?: Subscription;
  public chart?: ApexCharts;
  menuOpen = false;

    constructor(private zone: NgZone) {}

  ngOnInit(): void {}

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
        setTimeout(() => {
    if (this.hasStaticValues()) {
      this.buildFromStaticChartItems();
    }
  }, 50);
    });
}

  onCardClick() {
    this.cardClick.emit();

    if (this.path) {
      if (typeof this.path === 'string') {
        this.route.navigate([this.path]);
      } else {
        this.route.navigate(this.path);
      }
    }
  }

  ngOnDestroy(): void {
    this.dataSub?.unsubscribe();
    if (this.chart) {
      this.chart.destroy();
    }
  }

  private hasStaticValues(): boolean {
    return (
      this.chartItems?.length &&
      this.chartItems.every(item => typeof item.value === 'number')
    );
  }





  /* ------------------- Builders ------------------- */
  private buildFromStaticChartItems(): void {

    const labels: string[] = [];
    const values: number[] = [];
    const colors: string[] = [];

    for (const item of this.chartItems!) {
      const label = item.data || item.key || 'Unknown';
      const value = item.value!;
      if (typeof value !== 'number') {
        this.error = `Invalid value for "${label}"`;
        return;
      }
      labels.push(label);
      values.push(value);
      colors.push(this.extractColor(item.extraClasses || '') || this.getFallbackColor(colors.length));
    }

    this.renderApexChart(labels, values, colors);
  }


  private buildFromArray(rows: any[], labelKey: string, valueKey: string) {
    const labels = rows.map(r => String(r?.[labelKey] ?? ''));
    const values = rows.map(r => {
      const n = Number(r?.[valueKey]);
      return isNaN(n) ? 0 : n;
    });
    const colors = labels.map((_, i) =>
      this.extractColor(this.chartItems?.[i]?.extraClasses || '') || this.getFallbackColor(i)
    );

    this.renderApexChart(labels, values, colors);
  }


  private renderApexChart(labels: string[], series: number[], colors: string[]) {
  if (this.chart) {
    this.chart.destroy();
  }

  const container = this.chartContainer.nativeElement;
  const width = container.offsetWidth;

  if (!width || width <= 0) {
    setTimeout(() => this.renderApexChart(labels, series, colors), 50);
    return;
  }

  const total = series.reduce((a, b) => a + b, 0);

  const options: ApexCharts.ApexOptions = {
    series,
    chart: {
      type: 'donut',
      height: 350,
      width: '100%',
      toolbar: { show: false },
      animations: { enabled: true },
      events: {
        dataPointSelection: (event: any, chartContext: any, config: any) => {
          const index = config.dataPointIndex;
          const path = this.path?.[index];

          if (path) {
            // Run navigation outside Angular to avoid change detection issues
            this.zone.run(() => {
              this.route.navigateByUrl(path);
            });
          }
        }
      }
    },
    labels,
    colors,
    plotOptions: {
      pie: {
        donut: {
          size: '55%',
          labels: {
            show: true,
            total: {
              show: true,
              label: 'Total',
              fontSize: '16px',
              fontWeight: 600,
              color: getComputedStyle(document.documentElement).getPropertyValue('--text-1').trim(),
              formatter: () => total.toLocaleString(),
            },
          },
        },
      },
    },
    dataLabels: { enabled: false },
    legend: {
      position: 'bottom',
      horizontalAlign: 'center',
      fontSize: '12px',
      markers: { size: 8 },
      itemMargin: { horizontal: 3, vertical: 3 },
      offsetY: 10,
    },
    tooltip: {
      y: {
        formatter: (val: number) => {
          const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
          return `${val} (${pct}%)`;
        },
      },
    },
    responsive: [
      {
        breakpoint: 480,
        options: { chart: { height: 300 }, legend: { position: 'bottom' } },
      },
    ],
  };

  this.chart = new ApexCharts(container, eaApex(options, {keepColors: true}));

  // Render, then re-enable animations
  this.chart.render().then(() => {
    setTimeout(() => {
      this.chart?.updateOptions(
        { animations: { enabled: true, easing: 'easeout', speed: 800 } },
        false,
        true
      );
    }, 50);
  });
}
  /* ------------------- Export (PNG / SVG) ------------------- */
  exportChart(format: 'png' | 'svg' = 'png'): void {
    if (!this.chart) {
      LoggingService.warn('Chart not ready');
      return;
    }
  }

  private triggerDownload(dataURI: string, filename: string): void {
    const a = document.createElement('a');
    a.href = dataURI;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  private sanitizeTitle(): string {
    return (this.chartTitle || 'donut-chart')
      .replace(/[^a-z0-9\-_]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase();
  }

   toggleMenu(){
     this.menuOpen = !this.menuOpen;
   }

  /* ------------------- Color Helpers ------------------- */
  private getFallbackColor(index: number): string {
    const palette = eaSeriesColors()

    return palette[index % palette.length];
  }

  private extractColor(cssClass?: string): string | null {
    if (!cssClass) return null;
    const div = document.createElement('div');
    div.className = cssClass;
    div.style.display = 'none';
    document.body.appendChild(div);
    const color = getComputedStyle(div).backgroundColor;
    document.body.removeChild(div);
    return color && color !== 'rgba(0, 0, 0, 0)' ? color : null;
  }
}
