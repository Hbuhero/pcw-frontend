
import { Directive, Input, OnInit, ElementRef, EventEmitter, Output, OnDestroy, AfterViewInit, NgZone } from '@angular/core';
import { MatSelect } from '@angular/material/select';
import { fromEvent, Subject } from 'rxjs';
import { debounceTime, takeUntil, tap } from 'rxjs/operators';

@Directive({
    selector: '[gInfiniteScroll]',
    standalone: false
})
export class SelectInfiniteScrollDirective implements OnInit, OnDestroy, AfterViewInit {

    @Input() threshold = '15%';
    @Input() debounceTime = 150;
    @Input() complete: boolean;
    @Output() infiniteScroll = new EventEmitter<void>();

    private panel: Element;
    private thrPx = 0;
    private thrPc = 0;
    private singleOptionHeight = 3;

    private destroyed$ = new Subject<boolean>();

    constructor(private select: MatSelect, private ngZone: NgZone) {
    }

    ngOnInit() {
        this.evaluateThreshold();
    }

    // ngAfterViewInit() {
    //     this.select.openedChange.pipe(
    //         takeUntil(this.destroyed$)
    //     ).subscribe((opened) => {
    //         if (opened) {
    //             this.panel = this.select.panel.nativeElement;
    //             this.singleOptionHeight = this.getSelectItemHeightPx();
    //             this.registerScrollListener();
    //         }
    //     });
    // }


  ngAfterViewInit() {
    this.select.openedChange
      .pipe(takeUntil(this.destroyed$))
      .subscribe((opened) => {
        if (opened) {
          // Wait until the panel is available in the DOM
          setTimeout(() => {
            if (this.select.panel) {
              this.panel = this.select.panel.nativeElement;
              this.singleOptionHeight = this.getSelectItemHeightPx();
              this.registerScrollListener();
            }
          });
        }
      });
  }


  getSelectItemHeightPx(): number {
        return parseFloat(getComputedStyle(this.panel).fontSize) * 3;
    }

    ngOnDestroy() {
        this.destroyed$.next(true);
        this.destroyed$.complete();
    }

    evaluateThreshold() {
        if (this.threshold.lastIndexOf('%') > -1) {
            this.thrPx = 0;
            this.thrPc = (parseFloat(this.threshold) / 100);

        } else {
            this.thrPx = parseFloat(this.threshold);
            this.thrPc = 0;
        }
    }

    registerScrollListener() {
        fromEvent(this.panel, 'scroll').pipe(
            takeUntil(this.destroyed$),
            debounceTime(this.debounceTime),
            tap((event) => {
                this.handleScrollEvent(event);
            })
        ).subscribe();
    }

    handleScrollEvent(event) {

      if (!this.panel) return;

      this.ngZone.runOutsideAngular(() => {
            if (this.complete) {
                return;
            }
            const countOfRenderedOptions = this.select.options.length;
            const infiniteScrollDistance = this.singleOptionHeight * countOfRenderedOptions;
            const threshold = this.thrPc !== 0 ? (infiniteScrollDistance * this.thrPc) : this.thrPx;

            // const scrolledDistance = this.panel.clientHeight + event.target.scrollTop;

        const scrolledDistance = this.panel.clientHeight + (event.target as HTMLElement).scrollTop;


        if ((scrolledDistance + threshold) >= infiniteScrollDistance) {
                this.ngZone.run(() => this.infiniteScroll.emit());
            }
        });
    }

}
