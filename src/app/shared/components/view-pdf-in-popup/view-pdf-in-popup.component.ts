import {Component, Inject, OnInit} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialogRef} from "@angular/material/dialog";
import {getFileCategory} from "../../helpers/functions.helper";

@Component({
  selector: 'app-view-pdf-in-popup',
  templateUrl: './view-pdf-in-popup.component.html',
  styleUrl: './view-pdf-in-popup.component.scss',
  standalone: false
})
export class ViewPdfInPopupComponent implements OnInit {

  base64: string;
  url: string;
  title: string;
  fileType: 'PDF' | 'IMAGE' | 'VIDEO' | 'AUDIO' | 'CSV' | 'EXCEL' | 'OTHER' = 'OTHER'

  constructor(
    @Inject(MAT_DIALOG_DATA) data,
    private dialogRef: MatDialogRef<ViewPdfInPopupComponent>
  ) {
    this.url = data?.url;
    this.base64 = data?.base64;
    this.title = data?.title;
    this.fileType = getFileCategory(data?.fileType);
  }

  get previewSrc(): string {
    if (this.url) return this.url;
    if (!this.base64) return '';
    switch (this.fileType) {
      case 'IMAGE':
        return 'data:image/png;base64,' + this.base64;
      case 'VIDEO':
        return 'data:video/mp4;base64,' + this.base64;
      case 'AUDIO':
        return 'data:audio/mp3;base64,' + this.base64;
      default:
        return this.base64;
    }
  }

  ngOnInit() {

  }

  closeThisModal(close: boolean) {
    if (close) {
      this.dialogRef.close();
    }
  }


}
