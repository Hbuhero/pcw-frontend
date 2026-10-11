import {LoggingService} from '../../../../services/logging.service';
import { Component, ElementRef, Input, OnDestroy, OnInit, AfterViewInit, ViewChild, NgZone, EventEmitter, Output, inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { Subscription } from 'rxjs';
import { StoreItemActions } from '../../../../store/entities/store-item/store-item.actions';
import { selectStoreItems } from '../../../../store/entities/store-item/store-item.selectors';
import ApexCharts from 'apexcharts';
import { Router } from '@angular/router';
import {eaApex} from '../../../helpers/ea-chart';

@Component({
  selector: 'app-reusable-area-chart',
  standalone: false,
  templateUrl: './reusable-area-chart.component.html',
  styleUrls: ['./reusable-area-chart.component.scss']
})
export class ReusableAreaChartComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('chartContainer', { static: true }) chartContainer!: ElementRef;

  @Input() title: string = 'Line Chart';
  @Input() seriesName: string = 'Series 1';
  @Input() xField: string = 'x';
  @Input() yField: string = 'y';
  @Input() yAxisTitle: string = 'Value';
  @Input() xAxisType: 'datetime' | 'category' | 'numeric' = 'datetime';
  @Input() colors: string[] = [];


  @Input() path: string | any[] = '';  

  @Output() cardClick = new EventEmitter<void>();

  route = inject(Router);
  private chart?: ApexCharts;
  private hasRendered = false;
  menuOpen =false;

  private _data: { x: any; y: any }[] = [];
  @Input()
  set data(value: { x: any; y: any }[]) {
    this._data = value || [];
    if (this.hasRendered) this.renderChart();
  }

  constructor(private zone: NgZone) {}

  ngOnInit(): void {}

  ngAfterViewInit(): void {
  this.zone.runOutsideAngular(() => {
    setTimeout(() => {
      if (this._data.length && !this.hasRendered) {
        this.renderChart();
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

private renderChart(): void {
  if (!this.chartContainer?.nativeElement) return;


  const el = this.chartContainer.nativeElement as HTMLElement;

  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) {
    setTimeout(() => this.renderChart(), 100);
    return;
  }

  window.addEventListener('resize', () => {
  this.chart?.updateOptions({}, false, true);
});


  if (this.chart) {
    try {
      this.chart.destroy();
    } catch {}
  }

  const formattedData = (this._data || [])
    .filter(d => d && d.x != null && d.y != null)
    .map(d => ({
      x: this.xAxisType === 'datetime' ? new Date(d.x).getTime() : d.x,
      y: Number(d.y) || 0,
    }));

  if (!formattedData.length) return;
  if (!formattedData.length || formattedData.some(p => isNaN(p.y))) {
  LoggingService.warn('Chart skipped — invalid or empty data', formattedData);
  return;
}
const { width, height } = el.getBoundingClientRect();
if (!width || !height || isNaN(width) || isNaN(height)) {
  setTimeout(() => this.renderChart(), 100);
  return;
}


  const options: ApexCharts.ApexOptions = {
    chart: {
      type: 'area',
      height: 350,
      parentHeightOffset: 0,
      toolbar: { show: false },
      events: {
          dataPointSelection: (event: any, chartContext: any, config: any) => {
            const index = config.dataPointIndex;
            const path = this.path?.[index];
            if (path) {
              this.route.navigateByUrl(path);
            }
          }
        }
    },
    series: [{ name: this.seriesName, data: formattedData }],
    dataLabels: { enabled: false },
    stroke: { curve: 'smooth', width: 3 },
    fill: {
      type: 'gradient',
      gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0, stops: [0, 100] },
    },
    xaxis: {
      type: this.xAxisType,
      labels: { datetimeUTC: false },
    },
    yaxis: {
      title: { text: this.yAxisTitle, offsetX: 5, style: { fontSize: '10px', fontWeight: 700 } },
      labels: { formatter: val => val.toFixed(0) },
    },
    colors: this.colors,
    tooltip: {
      shared: false,
      y: { formatter: val => val.toFixed(0) },
    },
  };

  this.chart = new ApexCharts(el, eaApex(options, {keepColors: true}));
  this.zone.runOutsideAngular(async () => {
    await this.chart!.render();
    this.hasRendered = true;
  });
}


  /* ------------------- Export (PNG / SVG) ------------------- */
  exportChart(format: 'png' | 'svg' = 'png'): void {
    if (!this.chart) {
      LoggingService.warn('Chart not ready');
      return;
    }
  }

  toggleMenu(){
    this.menuOpen = !this.menuOpen;
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }
}

