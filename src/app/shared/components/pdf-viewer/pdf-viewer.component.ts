import {Component, Input} from '@angular/core';
import {CommonModule} from '@angular/common';
import {PdfViewerCoreComponent} from './pdf-viewer-core.component';

@Component({
    selector: 'app-pdf-viewer',
    standalone: true,
    imports: [CommonModule, PdfViewerCoreComponent],
    templateUrl: './pdf-viewer.component.html',
    styleUrl: './pdf-viewer.component.scss'
})
export class PdfViewerComponent {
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
}
