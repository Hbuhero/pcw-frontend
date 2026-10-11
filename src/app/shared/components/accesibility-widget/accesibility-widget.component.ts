import { Component, OnInit, AfterViewInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';

declare global {
  interface Window {
    myWidgetConfig?: any;
    egaAccessibilityWidget?: any;
  }
}
@Component({
  selector: 'app-accesibility-widget',
  standalone: false,
  template: `
    <div class="wrap">
      @if (isLoading) {
        <div class="loading">
          <ea-spinner label="Loading accessibility tools…"/>
        </div>
      }
      <div class="host" #widgetContainer id="accessibility-container"></div>
    </div>
  `,
  styles: [`
    .wrap { position: relative; height: 90vh; width: 100%; }
    .loading {
      position: absolute; inset: 0; z-index: 50; display: flex; align-items: center; justify-content: center;
      background: var(--scrim); backdrop-filter: blur(var(--blur-card)); animation: fadeIn var(--dur-pop) ease-out;
    }
    .host { height: 100%; width: 100%; overflow: hidden; }
  `]
})
export class AccesibilityWidgetComponent implements AfterViewInit {
  isLoading = false;
  private timeoutHandle: any;

  @ViewChild('widgetContainer') widgetContainer!: ElementRef<HTMLDivElement>;

  ngAfterViewInit(): void {
    window.myWidgetConfig = {
      integration: { targetSelector: '#accessibility-container' }
    };

    if (window.egaAccessibilityWidget) {
      this.initWidget();
      return;
    }

    const script = document.createElement('script');
    script.src = '/assets/js/ega-accessibility.js';
    script.onload = () => this.initWidget();
    document.body.appendChild(script);

    // Fallback timeout after 10 seconds
    this.timeoutHandle = setTimeout(() => {
      if (this.isLoading) {
        this.isLoading = false;
      }
    }, 10000);
  }

  private initWidget(): void {
    window.egaAccessibilityWidget.init(window.myWidgetConfig);

    setTimeout(() => {
      this.isLoading = false;
    }, 600);
  }

  ngOnDestroy(): void {
    if (this.timeoutHandle) {
      clearTimeout(this.timeoutHandle);
    }
  }
}

