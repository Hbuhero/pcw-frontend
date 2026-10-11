import {LoggingService} from '../../../../services/logging.service';
import {Component, Input, OnChanges, SimpleChanges} from '@angular/core';
import {ApexNonAxisChartSeries} from 'ng-apexcharts';
import {ChartOptions} from '../dashboards.interface';
import {eaApex} from '../../../helpers/ea-chart';

@Component({
    selector: 'app-reusable-pie-chart',
    templateUrl: './reusable-pie-chart.component.html',
    styleUrl: './reusable-pie-chart.component.scss',
    standalone: false
})
export class ReusablePieChartComponent implements OnChanges {
  @Input({required: true}) type: 'pie' | 'donut' | 'radialBar' | 'polarArea';
  @Input({required: true}) series: ApexNonAxisChartSeries;
  @Input({required: true}) labels: string[];
  @Input() isSemiDonut: boolean = false;
  @Input() colors: string[];
  @Input() height: number = 350;
  @Input() legendPosition: 'bottom' | 'right' | 'top' | 'left' = 'bottom';
  @Input() legendShow: boolean = true;
  @Input() asPercentageData: boolean = false;
  @Input() total: any;
  @Input() hollowSize: number = 60;
  protected chartOptions: Partial<ChartOptions>;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes) {
      this.drawChart();
    }
  }

  protected hasValues(series: ApexNonAxisChartSeries): boolean {
    let total = 0
    series?.forEach(s => total += s);
    return total > 0;
  }

  private drawChart() {
    if (this.type === 'radialBar') {
      this.total = this.total ?? this.series?.reduce((a, b) => Number(a) + Number(b), 0);
      this.isSemiDonut ? this.drawSemiRadialChart() : this.drawRadialChart();
    } else {
      this.isSemiDonut ? this.drawSemiDonutChart() : this.drawPieChart();
    }
  }

  private drawPieChart() {
    this.chartOptions = eaApex({
      series: this.series,
      chart: {
        width: '100%',
        height: this.height,
        type: this.type,
      },
      legend: {
        show: this.legendShow,
        position: this.legendPosition,
      },
      colors: this.colors,
      fill: {
        type: "gradient"
      },
      theme: {
        mode: document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
      },
      labels: this.labels,
      responsive: [
        {
          breakpoint: 480,
          options: {
            chart: {
              width: 300,
            },
            legend: {
              position: 'bottom',
            },
          },
        },
      ]
    }, {keepColors: true});
  }

  private drawSemiDonutChart() {
    this.chartOptions = eaApex({
      series: this.series,
      chart: {
        width: '100%',
        height: this.height,
        type: 'donut',
      },
      legend: {
        show: this.legendShow,
        position: this.legendPosition,
      },
      colors: this.colors,
      fill: {
        type: "gradient"
      },
      theme: {
        mode: document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
      },
      labels: this.labels,
      plotOptions: {
        pie: {
          startAngle: -90,
          endAngle: 90,
          offsetY: 10
        }
      },
      grid: {
        padding: {
          bottom: -(this.height / 2) + 35
        }
      },
      responsive: [
        {
          breakpoint: 480,
          options: {
            chart: {
              width: 300,
            },
            legend: {
              position: 'bottom',
            },
          },
        },
      ]
    }, {keepColors: true});
  }

  private drawRadialChart() {
    // LoggingService.log('total', this.total);
    const newTotal = this.total;
    this.chartOptions = eaApex({
      series: this.asPercentageData ? this.series.map((d) => this.getPercentage(d, newTotal)) : this.series,
      chart: {
        width: '100%',
        height: this.height,
        type: this.type,
      },
      legend: {
        show: this.legendShow,
        position: this.legendPosition,
      },
      colors: this.colors,
      fill: {
        type: "gradient"
      },
      theme: {
        mode: document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
      },
      labels: this.labels,
      responsive: [
        {
          breakpoint: 480,
          options: {
            chart: {
              width: 300,
            },
            legend: {
              position: 'bottom',
            },
          },
        },
      ],
      plotOptions: {
        radialBar: {
          hollow: {
            size: this.hollowSize?.toString() + '%'
          },
          dataLabels: this.asPercentageData ? {
            name: {
              fontSize: "10px"
            },
            value: {
              fontSize: "18px"
            },
            total: {
              show: true,
              label: "Total",
              formatter: function (w) {
                return newTotal?.toString();
              }
            }
          }:{},
        }
      }
    }, {keepColors: true});
  }

  private drawSemiRadialChart() {
    this.chartOptions = eaApex({
      series: this.series,
      chart: {
        type: this.type,
        width: '100%',
        height: this.height,
        offsetY: -20
      },
      labels: this.labels,
      fill: {
        type: "gradient",
      },
      legend: {
        show: false,
        position: this.legendPosition,
      },
      colors: this.colors,
      theme: {
        mode: document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark'
      },
      plotOptions: {
        radialBar: {
          startAngle: -90,
          endAngle: 90,
          track: {
            background: getComputedStyle(document.documentElement).getPropertyValue("--track").trim(),
            strokeWidth: "100%",
            margin: 5, // margin is in pixels
            dropShadow: {
              enabled: true,
              top: 2,
              left: 0,
              opacity: 0.31,
              blur: 2
            }
          },
          dataLabels: {
            name: {
              show: false
            },
            value: {
              offsetY: -2,
              fontSize: "22px"
            }
          }
        }
      },
      responsive: [
        {
          breakpoint: 480,
          options: {
            chart: {
              width: 300,
            },
            legend: {
              position: 'bottom',
            },
          },
        },
      ],
    }, {keepColors: true});
  }

  private getPercentage(value: number, total: number): number {
    // LoggingService.log(value, total)
    const d = Math.round(((value * 100) / total) * 10) / 10;
    LoggingService.log(d);
    return d
  }

}
