import {
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexFill,
  ApexGrid,
  ApexLegend,
  ApexMarkers,
  ApexNonAxisChartSeries,
  ApexPlotOptions,
  ApexResponsive,
  ApexStates,
  ApexStroke,
  ApexTheme,
  ApexTitleSubtitle,
  ApexTooltip,
  ApexXAxis,
  ApexYAxis,
} from 'ng-apexcharts';

export type ChartOptions = {
  series: ApexAxisChartSeries | ApexNonAxisChartSeries;
  chart: ApexChart;
  dataLabels: ApexDataLabels;
  plotOptions: ApexPlotOptions;
  stroke: ApexStroke;
  tooltip: ApexTooltip;
  responsive: ApexResponsive[];
  labels: string[];
  xaxis: ApexXAxis;
  yaxis: ApexYAxis | ApexYAxis[];
  markers: ApexMarkers;
  fill: ApexFill;
  legend: ApexLegend;
  grid: ApexGrid;
  colors: any;
  states: ApexStates;
  theme: ApexTheme;
  title: ApexTitleSubtitle;
};


export interface CounterCard {
  title: string;
  icon: string;
  value: string;
  valueStyle?: string;
  titleStyle?: string;
  iconStyle: string;
}

export interface MemberStateAdmin {
  fullName: string;
  countryName: string;
  imageUrl?: string;
  isActive: boolean;
}

export interface LoginStatus {
  title?:string;
  isSemiDonut?: boolean,
  series: number[],
  labels: string[]
}
