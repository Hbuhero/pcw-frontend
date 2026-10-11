import {LoggingService} from '../../../services/logging.service';
import {Component, Input, OnChanges, OnInit, SimpleChanges, ViewChild} from '@angular/core';
import {CommonModule} from '@angular/common';
import {DomSanitizer, SafeResourceUrl} from '@angular/platform-browser';
import {MatTooltipModule} from '@angular/material/tooltip';
import {NgxExtendedPdfViewerModule} from 'ngx-extended-pdf-viewer';
import {IconComponent} from '../../ui/core/icon.component';

@Component({
    selector: 'app-pdf-viewer-core',
    standalone: true,
    imports: [CommonModule, IconComponent, MatTooltipModule, NgxExtendedPdfViewerModule],
    templateUrl: './pdf-viewer-core.component.html',
    styleUrl: './pdf-viewer-core.component.scss'
})
export class PdfViewerCoreComponent implements OnChanges, OnInit {
  @Input() fullscreenDiv;
  @Input() height = '90vh';
  @Input() filenameForDownload = '';
  @Input() showBookmarkButton = false;
  @Input() showDownloadButton = true;
  @Input() showFindButton = true;
  @Input() showHandToolButton = true;
  @Input() showOpenFileButton = false;
  @Input() textLayer = true;
  @Input() zoom = 'page-width';
  @Input() base64Src: string;
  @Input() url: string;
  @Input() useIframe: boolean = false;

  showOpenFullscreenBtn = true;
  @ViewChild('fullscreen') divRef;
  fullScreenMode: boolean;
  originalHeight = this.height;

  constructor(private sanitizer: DomSanitizer) {}

  get safeBase64Src(): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(this.base64Src);
  }

  ngOnInit() {
    LoggingService.log(this.url);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['base64Src']?.currentValue) {
      this.base64Src = changes['base64Src']?.currentValue;
    }
    if (changes['url']?.currentValue) {
      this.url = changes['url']?.currentValue;
    }
  }

  toggleFullScreen() {
    const elem = this.divRef.nativeElement;

    if (this.showOpenFullscreenBtn) {
      this.height = '100vh';
      if (elem.requestFullscreen) {
        elem.requestFullscreen();
      } else if (elem.mozRequestFullScreen) {
        elem.mozRequestFullScreen();
      } else if (elem.webkitRequestFullScreen) {
        elem.webkitRequestFullScreen();
        elem.webkitRequestFullScreen(elem.ALLOW_KEYBOARD_INPUT);
      }
    } else {
      this.height = this.originalHeight;
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }

    this.showOpenFullscreenBtn = !this.showOpenFullscreenBtn;
  }
}
