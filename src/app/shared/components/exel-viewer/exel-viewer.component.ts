import {LoggingService} from '../../../services/logging.service';
import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import type * as XLSX from 'xlsx';

type SheetData = {
  name: string;
  headers: string[];
  rows: any[][];
};

@Component({
  selector: 'app-exel-viewer',
  standalone: false,
  templateUrl: './exel-viewer.component.html',
  styleUrl: './exel-viewer.component.scss'
})
export class ExelViewerComponent implements OnInit, OnChanges {
  @Input() fileUrl: string;
  @Input() base64: string;
  @Output() base64Output = new EventEmitter<string>();
  @ViewChild('fileInput') fileInputRef!: ElementRef<HTMLInputElement>;
  sheets: SheetData[] = [];
  activeSheetIndex = 0;

  get currentSheet(): SheetData | null {
    return this.sheets[this.activeSheetIndex] ?? null;
  }

  get currentHeaders(): string[] {
    return this.currentSheet?.headers ?? [];
  }

  get currentRows(): any[][] {
    return this.currentSheet?.rows ?? [];
  }

  async ngOnChanges(changes: SimpleChanges) {
    if (changes['base64'] && this.base64) {
      try {
        const XLSX = await import('xlsx');
        const binary = this.base64ToArrayBuffer(this.base64);
        const workbook = XLSX.read(binary, {type: 'array'});
        this.loadWorkbook(workbook);
      } catch (err) {
        LoggingService.error('Failed to parse Base64 input', err);
      }
    }
  }

  base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binaryString = window.atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
  }

  getBase64(file: File): Promise<string | ArrayBuffer | null> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file); // Converts to Base64
      reader.onload = () => resolve(reader.result);
      reader.onerror = error => reject(error);
    });
  }

  ngOnInit() {
    if (this.fileUrl) {
      this.loadFromUrl().then();
    }
  }

  /** File input */
  async onFileInput(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    try {
      const base64String = await this.getBase64(file);
      // Base64 without `data:*/*;base64,`
      const rawBase64 = (base64String as string).split(',')[1];
      this.base64Output.emit(rawBase64);
    } catch (err) {
      LoggingService.error('Error converting file:', err);
    }
    this.handleFile(input.files[0]);
    input.value = ''; // reset input
  }

  /** Drag & Drop */
  onDragOver(event: DragEvent) {
    event.preventDefault();
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    const file = event.dataTransfer?.files?.[0];
    if (file) this.handleFile(file);
  }

  /** Handle file */
  async handleFile(file: File) {
    const XLSX = await import('xlsx');
    const data = await file.arrayBuffer();
    this.loadWorkbook(XLSX.read(data, {type: 'array'}));
  }

  /** Load from URL */
  async loadFromUrl() {
    if (!this.fileUrl) return;
    try {
      const XLSX = await import('xlsx');
      const res = await fetch(this.fileUrl);
      const buf = await res.arrayBuffer();
      this.loadWorkbook(XLSX.read(buf, {type: 'array'}));
    } catch (err) {
      LoggingService.error('Failed to fetch file from URL', err);
      // alert('Could not load file from URL');
    }
  }

  /** Parse workbook */
  async loadWorkbook(workbook: XLSX.WorkBook) {
    const XLSX = await import('xlsx');
    this.sheets = workbook.SheetNames.map(name => {
      const ws = workbook.Sheets[name];
      const raw = XLSX.utils.sheet_to_json(ws, {header: 1}) as any[][];
      const headers = (raw[0] ?? []).map(h => h?.toString() ?? '');
      const rows = raw.slice(1);
      return {name, headers, rows};
    });
    this.activeSheetIndex = 0;
  }

  /** Select sheet */
  selectSheet(i: number) {
    this.activeSheetIndex = i;
  }

  /** Download current sheet */
  async downloadCurrent() {
    if (!this.currentSheet) return;
    const XLSX = await import('xlsx');
    const ws = XLSX.utils.aoa_to_sheet([this.currentHeaders, ...this.currentRows]);
    const wb = XLSX.utils.book_new();
    const filename = this.fileUrl ? this.fileUrl?.split('/').pop() : `${this.currentSheet.name || 'sheet'}.xlsx`;
    XLSX.utils.book_append_sheet(wb, ws, this.currentSheet.name || 'Sheet1');
    XLSX.writeFile(wb, filename);
  }
}
