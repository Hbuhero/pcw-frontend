import {LoggingService} from '../../../../services/logging.service';
import { Component, Input, OnChanges, SimpleChanges, ChangeDetectorRef, inject, Output, EventEmitter } from '@angular/core';
import {
  ApexAxisChartSeries,
  ApexChart,
  ApexXAxis,
  ApexYAxis,
  ApexDataLabels,
  ApexPlotOptions,
  ApexGrid,
  ApexTooltip,
  ApexLegend
} from 'ng-apexcharts';
import { UserProfileModel } from '../../../../store/entities/system-configurations/user-role/user-role.model';
import { Router } from '@angular/router';
import {eaApex} from '../../../helpers/ea-chart';

export type ChartOptions = {
  series: ApexAxisChartSeries;
  chart: ApexChart;
  xaxis: ApexXAxis;
  yaxis: ApexYAxis;
  dataLabels: ApexDataLabels;
  plotOptions: ApexPlotOptions;
  grid: ApexGrid;
  tooltip: ApexTooltip;
  legend: ApexLegend;
  colors: string[];
  title?: { text: string; style?: any };
};

@Component({
  selector: 'app-horizontal-bar-chart',
  standalone: false,
  templateUrl: './horizontal-bar-chart.component.html',
  styleUrls: ['./horizontal-bar-chart.component.scss']
})
export class HorizontalBarChartComponent implements OnChanges {

  private cdr = inject(ChangeDetectorRef)
  user: UserProfileModel;

  @Input() title = 'Chart Title';
  @Input() data: { label?: string; value?: number; data?: string }[] = [];
  @Input() color = '';
  @Input() permissions = [];
  @Input() roles = [];


  @Input() path: string | any[] = '';  

  @Output() cardClick = new EventEmitter<void>();

  route = inject(Router);

  userRole: string = '';
  userPermissions: any = [];
  userLoaded: boolean = false;
  menuOpen = false;


  chartOptions!: Partial<ChartOptions>;
  safeData: { label: string; value: number }[] = [];


  ngOnChanges(_: SimpleChanges) {
    // Delay chart creation to avoid lifecycle errors
    setTimeout(() => this.loadChart());
  }

  /** 👇 handle click navigation */
  onCardClick() {
    this.cardClick.emit();

    if (this.path) {
      // Allow both string and array inputs for Router navigation
      if (typeof this.path === 'string') {
        this.route.navigate([this.path]);
      } else {
        this.route.navigate(this.path);
      }
    }
  }

  loadChart() {
    // sanitize data
    this.safeData = this.data?.map(d => ({
      label: d.label ?? d.data ?? 'N/A',
      value: typeof d.value === 'number' ? d.value : 0
    })) ?? [];


    LoggingService.log("Normal data",this.data)
    LoggingService.log("Safe data",this.safeData)

    if (!this.safeData.length) {
      // no chart to render
      this.chartOptions = undefined;
      this.cdr.detectChanges();
      return;
    }

    this.chartOptions = eaApex({
      series: [
        {
          name: 'Value',
          data: this.safeData.map(d => d.value)
        }
      ],
      chart: {
        type: 'bar',
        height: 350,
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
      colors: this.color ? [this.color] : [],
      plotOptions: {
        bar: { horizontal: true, borderRadius: 6, barHeight: '60%' }
      },
      dataLabels: {
        enabled: true,
        formatter: val => val.toLocaleString(),
        offsetX: 10,
        style: { fontWeight: 800 }
      },
      xaxis: { categories: this.safeData.map(d => d.label), labels: {} },
      yaxis: {},
      
      tooltip: { enabled: true, y: { formatter: val => val.toLocaleString() } },
      legend: { show: false },
    }, {keepColors: true});
    this.cdr.detectChanges();
  }

  toggleMenu(){
    this.menuOpen = !this.menuOpen;
  }

  /* ------------------- Export (PNG / SVG) ------------------- */
  exportChart(format: 'png' | 'svg' = 'png'): void {
    return
  }
}
