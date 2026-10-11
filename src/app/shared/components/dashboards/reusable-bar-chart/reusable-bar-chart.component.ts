import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { ChartOptions } from '../dashboards.interface';
import { ApexAxisChartSeries } from 'ng-apexcharts';
import {eaApex} from '../../../helpers/ea-chart';

@Component({
    selector: 'app-reusable-bar-chart',
    templateUrl: './reusable-bar-chart.component.html',
    styleUrl: './reusable-bar-chart.component.scss',
    standalone: false
})
export class ReusableBarChartComponent implements OnChanges {
  protected chartOptions: Partial<ChartOptions>;
  @Input({ required: true }) type: 'bar'|'line'|'area';
  @Input({ required: true }) series: ApexAxisChartSeries;
  @Input() labels: string[];
  @Input() horizontal: boolean = false;
  @Input() stacked: boolean = false;
  @Input() colors: string[];
  @Input() height: number = 350;
  @Input() legendPosition: 'bottom'|'right'|'top'|'left' = 'bottom';
  @Input() legendShow: boolean = true;
  @Input() enableDataLabels: boolean = true;
  @Input() formatter: string = '';
  @Input() curve: "smooth" | "straight" | "stepline" | "monotoneCubic" |
    ("smooth" | "straight" | "stepline" | "monotoneCubic")[] = 'smooth';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes) {
      this.drawChart();
    }
  }

  private drawChart () {
    if (this.type === 'bar') {
      this.drawBarGraph();
    } else {
      this.drawLineGraph();
    }
  }

  private drawBarGraph() {
    this.chartOptions = eaApex({
      series: this.series,
      chart: {
        type: this.type,
        height: this.height,
        width: '100%',
        stacked: this.stacked
      },
      stroke: {
        width: 1,
        colors: [getComputedStyle(document.documentElement).getPropertyValue('--text-1').trim()]
      },
      dataLabels: {
        formatter: (val) => {
          return Number(val) + this.formatter;
        },
        enabled: this.enableDataLabels
      },
      plotOptions: {
        bar: {
          horizontal: this.horizontal
        }
      },
      theme: {
        mode: document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
      },
      xaxis: {
        categories: this.labels
      },
      fill: {
        opacity: 1
      },
      colors: this.colors,
      yaxis: {
        labels: {
          formatter: (val) => {
            return val+'';
          }
        }
      },
      legend: {
        position: this.legendPosition,
        horizontalAlign: "center"
      }
    }, {keepColors: true});
  }

  private drawLineGraph() {
    this.chartOptions = eaApex({
      series: this.series,
      chart: {
        type: this.type,
        height: this.height,
        width: '100%',
        stacked: this.stacked
      },
      stroke: {
        width: 2,
        curve: this.curve,
        colors: this.colors
      },
      dataLabels: {
        formatter: (val) => {
          return val+this.formatter;
        },
        enabled: this.enableDataLabels
      },
      plotOptions: {
        bar: {
          horizontal: this.horizontal
        }
      },
      theme: {
        mode: document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
      },
      xaxis: {
        categories: this.labels
      },
      fill: {
        opacity: 1
      },
      colors: this.colors,
      yaxis: {
        labels: {
          formatter: (val) => {
            return val+this.formatter;
          }
        }
      },
      legend: {
        position: this.legendPosition,
        horizontalAlign: "center"
      }
    }, {keepColors: true});
  }


  protected hasValues(series: ApexAxisChartSeries): boolean {
    return series?.length > 0
  }

}
