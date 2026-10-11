import {
  Component,
  Input,
  Output,
  EventEmitter,
  ElementRef,
  ViewChild,
  AfterViewInit,
  OnChanges,
  SimpleChanges,
  ChangeDetectionStrategy,
  HostListener,
  ChangeDetectorRef,
} from '@angular/core';

export interface HvStep {
  label: string;
  subtitle?: string;
  icon?: string;
}

@Component({
  selector: 'app-horizontal-vertical-stepper',
  standalone: false,
  templateUrl: './horizontal-vertical-stepper.component.html',
  styleUrls: ['./horizontal-vertical-stepper.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HorizontalVerticalStepperComponent implements AfterViewInit, OnChanges {
onStepKeydown($event: KeyboardEvent,_t12: number) {
throw new Error('Method not implemented.');
}
  @Input() steps: HvStep[] = [];
  @Input() activeIndex = 0;
  @Output() activeIndexChange = new EventEmitter<number>();
  @Output() stepChange = new EventEmitter<number>();

  @Input() orientation: 'horizontal' | 'vertical' = 'horizontal';
  @ViewChild('container', { static: true, read: ElementRef }) containerRef!: ElementRef<HTMLElement>;

  progressPct = 0;
  expandedIndex = 0;

  constructor(private cdr: ChangeDetectorRef) {}

  ngAfterViewInit() {
    Promise.resolve().then(() => this.updateProgress());
  }

  ngOnChanges(ch: SimpleChanges) {
    if (ch['activeIndex'] && !ch['activeIndex'].firstChange) {
      this.updateProgress();
      this.expandedIndex = this.activeIndex;
      this.cdr.detectChanges();
    }
    if (ch['steps']) {
      this.updateProgress();
      this.cdr.detectChanges();
    }
  }

  go(index: number) {
    if (!this.steps || this.steps.length === 0) return;
    if (index === this.activeIndex) return;
    const n = this.steps.length;
    this.activeIndex = Math.max(0, Math.min(index, n - 1));
    this.activeIndexChange.emit(this.activeIndex);
    this.stepChange.emit(this.activeIndex);
    this.updateProgress();
    this.expandedIndex = this.activeIndex;
    this.cdr.detectChanges();
  }

  next() {
    this.go(this.activeIndex + 1);
  }

  prev() {
    this.go(this.activeIndex - 1);
  }

  updateProgress() {
  const n = this.steps?.length ?? 0;
  if (n < 2) {
    this.progressPct = 10;
    return;
  }

  // Spread steps evenly from 10% (first) to 90% (last)
  this.progressPct = 10 + (this.activeIndex / (n - 1)) * 80;
}





  isCollapsed(index: number): boolean {
    if (this.orientation !== 'vertical') return false;
    const w = this.containerRef.nativeElement.clientWidth;
    return w < 500 && index !== this.expandedIndex;
  }

  onHeaderClick(index: number) {
    if (this.orientation === 'vertical') {
      this.expandedIndex = index;
    }
    this.go(index);
  }

  @HostListener('window:resize')
  onResize() {
    this.expandedIndex = this.activeIndex;
    this.cdr.detectChanges();
  }

  @HostListener('window:keydown', ['$event'])
  onGlobalKeydown(event: KeyboardEvent) {
    if (this.orientation === 'horizontal' && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      if (event.key === 'ArrowLeft') this.prev();
      if (event.key === 'ArrowRight') this.next();
      if (event.key === 'Home') this.go(0);
      if (event.key === 'End') this.go(this.steps.length - 1);
    }
  }
}
