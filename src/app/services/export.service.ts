// src/app/services/export.service.ts
import { Injectable } from '@angular/core';
import { NotificationService } from './notification.service';

export interface ExportOptions {
  title?: string;
  subtitle?: string;
  includeRowNumbers?: boolean;
}

// Print palette for exported files (Excel, PDF, Word cannot read CSS variables).
// Values are the Portico Construction Works light-theme tokens: --accent, --text-1, --page band, --rule, --text-3.
const BRAND = '0E8FA8';
const BRAND_DARK = '0C2236';
const BAND = 'E8F1F9';
const BORDER = 'D5DEE6';
const MUTED = '5B6B79';

@Injectable({ providedIn: 'root' })
export class ExportService {

  constructor(private notificationService: NotificationService) {}


  performExport(
    format: string,
    data: any[],
    columns: any[],
    fileName: string,
    options: ExportOptions = {}
  ): void {
    const fmt = format.toLowerCase();
    const valid = ['excel', 'pdf', 'word'];
    if (!valid.includes(fmt)) {
      this.notificationService.errorMessage('Unsupported format');
      return;
    }

    this.exportTo(fmt as 'excel' | 'pdf' | 'word', data, columns, fileName, options);
  }

  exportTo(
    format: 'excel' | 'pdf' | 'word',
    data: any[],
    columns: any[],
    fileName: string,
    options: ExportOptions = {}
  ): void {
    const cols = this.buildColumns(columns, options);
    const mapped = (data || []).map((item, index) => this.mapItem(item, cols, index));
    const extensions = { excel: 'xlsx', pdf: 'pdf', word: 'docx' };
    const safe = this.sanitizeFileName(fileName, extensions[format]);
    const opts: ExportOptions = {
      title: options.title?.trim() || this.titleFromFileName(fileName),
      subtitle: options.subtitle?.trim() || '',
      ...options,
    };

    switch (format) {
      case 'excel': void this.exportToExcel(mapped, cols, safe, opts); break;
      case 'pdf':   void this.exportToPdf  (mapped, cols, safe, opts); break;
      case 'word':  void this.exportToWord (mapped, cols, safe, opts); break;
    }
  }


  /** Normalises the table configuration columns and optionally prepends a row number column. */
  private buildColumns(columns: any[], options: ExportOptions): any[] {
    const cleaned = (columns || [])
      .filter(col => !!col?.name)
      .map((col, index) => ({
        name: col.name,
        label: this.stripHtml(String(col.label ?? '')).trim() || this.humanize(col.name) || `Column ${index + 1}`,
        type: col.type,
      }));

    if (options.includeRowNumbers === false) return cleaned;
    return [{ name: '__rowNumber', label: '#', type: 'number' }, ...cleaned];
  }

  private mapItem(item: any, columns: any[], index: number): any {
    const row: any = {};
    columns.forEach(col => {
      row[col.label] = col.name === '__rowNumber'
        ? index + 1
        : this.toCellValue(this.getNestedValue(item, col.name));
    });
    return row;
  }

  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((o, p) => (o && o[p] !== undefined && o[p] !== null) ? o[p] : '', obj);
  }

  /**
   * Table cells often carry rendered markup (avatars, flags, badges).
   * Exports need the readable text only, never the raw HTML.
   */
  private toCellValue(value: any): string | number {
    if (value === null || value === undefined) return '';
    if (typeof value === 'number') return value;
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (value instanceof Date) return value.toLocaleDateString('en-GB');
    if (Array.isArray(value)) return value.map(v => this.toCellValue(v)).filter(v => v !== '').join(', ');
    if (typeof value === 'object') {
      const readable = value.name ?? value.label ?? value.title ?? value.code;
      return readable ? this.stripHtml(String(readable)) : '';
    }
    return this.stripHtml(String(value));
  }

  private stripHtml(value: string): string {
    if (!value) return '';
    if (!/[<&]/.test(value)) return value.trim();

    const spaced = value
      .replace(/<\s*(br|\/p|\/div|\/li|\/tr|\/span|\/h[1-6])\s*\/?>/gi, ' ')
      .replace(/<[^>]*>/g, ' ');

    // Textarea decodes entities without ever parsing the content as markup.
    const decoder = document.createElement('textarea');
    decoder.innerHTML = spaced;

    return decoder.value.replace(/\s+/g, ' ').trim();
  }

  private humanize(name: string): string {
    return String(name || '')
      .split('.')
      .pop()
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/[_-]+/g, ' ')
      .replace(/^./, c => c.toUpperCase())
      .trim();
  }

  private sanitizeFileName(name: string, ext: string): string {
    const fallback = 'export';
    const base = (name || '').trim() || fallback;
    const wanted = `.${ext}`;
    if (base.toLowerCase().endsWith(wanted)) {
      return base.replace(/[/\\?%*:|"<>]/g, '-');
    }
    const clean = base.replace(/\.[^/.]+$/, '').replace(/[/\\?%*:|"<>]/g, '-');
    return `${clean}${wanted}`;
  }

  private titleFromFileName(fileName: string): string {
    const base = (fileName || '').replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim();
    if (!base || base.toLowerCase() === 'export') return 'Report';
    return base.replace(/^./, c => c.toUpperCase());
  }

  private generatedOn(): string {
    return new Date().toLocaleString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }


  private async exportToExcel(
    data: any[],
    columns: any[],
    fileName: string,
    options: ExportOptions
  ): Promise<void> {
    const excelJs = (await import('exceljs')) as any;
    const ExcelJS = excelJs.default ?? excelJs;
    const FileSaver = (await import('file-saver')) as any;
    const saveAs = (FileSaver.default ?? FileSaver).saveAs;

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Tanzania Destination Portal';
    workbook.created = new Date();

    const sheetName = (options.title || 'Report').replace(/[*?:/\\[\]]/g, ' ').slice(0, 31).trim() || 'Report';
    const sheet = workbook.addWorksheet(sheetName, {
      views: [{ state: 'frozen', ySplit: 5 }],
      pageSetup: {
        orientation: columns.length > 6 ? 'landscape' : 'portrait',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 },
      },
    });

    const lastCol = Math.max(columns.length, 1);
    const mergeAcross = (row: number) => sheet.mergeCells(row, 1, row, lastCol);

    // Title block
    mergeAcross(1);
    const titleCell = sheet.getCell('A1');
    titleCell.value = options.title || 'Report';
    titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${BRAND}` } };
    sheet.getRow(1).height = 30;

    mergeAcross(2);
    const subtitleCell = sheet.getCell('A2');
    subtitleCell.value = options.subtitle || '';
    subtitleCell.font = { name: 'Calibri', size: 11, italic: true, color: { argb: `FF${MUTED}` } };
    subtitleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    sheet.getRow(2).height = 18;

    mergeAcross(3);
    const metaCell = sheet.getCell('A3');
    metaCell.value = `Generated on ${this.generatedOn()}  •  ${data.length} record${data.length === 1 ? '' : 's'}`;
    metaCell.font = { name: 'Calibri', size: 10, color: { argb: `FF${MUTED}` } };
    metaCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    sheet.getRow(3).height = 16;

    sheet.getRow(4).height = 6;

    // Header row
    const headerRow = sheet.getRow(5);
    headerRow.values = columns.map(c => c.label);
    headerRow.height = 24;
    headerRow.eachCell(cell => {
      cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${BRAND_DARK}` } };
      cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: true };
      cell.border = {
        top: { style: 'thin', color: { argb: `FF${BRAND_DARK}` } },
        left: { style: 'thin', color: { argb: `FF${BRAND_DARK}` } },
        bottom: { style: 'thin', color: { argb: `FF${BRAND_DARK}` } },
        right: { style: 'thin', color: { argb: `FF${BRAND_DARK}` } },
      };
    });

    // Data rows
    data.forEach((item, index) => {
      const row = sheet.getRow(6 + index);
      row.values = columns.map(c => item[c.label] ?? '');
      row.height = 20;
      row.eachCell({ includeEmpty: true }, cell => {
        cell.font = { name: 'Calibri', size: 11, color: { argb: `FF${BRAND_DARK}` } };
        cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: false };
        if (index % 2 === 1) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${BAND}` } };
        }
        cell.border = {
          bottom: { style: 'thin', color: { argb: `FF${BORDER}` } },
          right: { style: 'thin', color: { argb: `FF${BORDER}` } },
        };
      });
      row.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
    });

    // Column widths sized to the longest visible value
    columns.forEach((col, index) => {
      const longest = data.reduce((max, item) => {
        const length = String(item[col.label] ?? '').length;
        return length > max ? length : max;
      }, col.label.length);
      sheet.getColumn(index + 1).width = col.name === '__rowNumber'
        ? 6
        : Math.min(Math.max(longest + 4, 14), 45);
    });

    if (data.length) {
      sheet.autoFilter = {
        from: { row: 5, column: 1 },
        to: { row: 5 + data.length, column: lastCol },
      };
    }

    const buffer = await workbook.xlsx.writeBuffer();
    saveAs(
      new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      fileName
    );
  }

  private async exportToPdf(
    data: any[],
    columns: any[],
    fileName: string,
    options: ExportOptions
  ): Promise<void> {
    const numCols = columns.length;

    let pageSize = 'A4';
    if (numCols > 6 && numCols <= 15) pageSize = 'A3';
    else if (numCols > 15) pageSize = 'A2';

    const pageOrientation = numCols > 6 ? 'landscape' : 'portrait';

    const widths = columns.map(c =>
      c.name === '__rowNumber' ? 22 : (numCols <= 6 ? '*' : 'auto')
    );

    const headerRow = columns.map(c => ({
      text: c.label,
      style: 'tableHeader',
      alignment: c.name === '__rowNumber' ? 'center' : 'left',
    }));

    const bodyRows = data.map(item =>
      columns.map(c => ({
        text: String(item[c.label] ?? ''),
        style: 'tableCell',
        alignment: c.name === '__rowNumber' ? 'center' : 'left',
      }))
    );

    const emptyRow = [{
      text: 'No records to display',
      colSpan: numCols,
      style: 'tableCell',
      alignment: 'center',
      italics: true,
      color: `#${MUTED}`,
      margin: [0, 8, 0, 8],
    }, ...Array(Math.max(numCols - 1, 0)).fill({})];

    const pdfMake = (await import('pdfmake/build/pdfmake')).default;
    const pdfFonts = await import('pdfmake/build/vfs_fonts');
    (pdfMake as any).vfs = (pdfFonts as any).vfs;

    const docDef: any = {
      pageOrientation,
      pageSize,
      pageMargins: [24, 32, 24, 40],
      content: [
        {
          columns: [
            {
              width: '*',
              stack: [
                { text: options.title || 'Report', style: 'title' },
                ...(options.subtitle ? [{ text: options.subtitle, style: 'subtitle' }] : []),
              ],
            },
            {
              width: 'auto',
              stack: [
                { text: `Generated on ${this.generatedOn()}`, style: 'meta', alignment: 'right' },
                {
                  text: `${data.length} record${data.length === 1 ? '' : 's'}`,
                  style: 'meta',
                  alignment: 'right',
                },
              ],
            },
          ],
        },
        {
          canvas: [{ type: 'line', x1: 0, y1: 0, x2: 760, y2: 0, lineWidth: 2, lineColor: `#${BRAND}` }],
          margin: [0, 8, 0, 12],
        },
        {
          table: {
            headerRows: 1,
            widths,
            dontBreakRows: true,
            body: [headerRow, ...(bodyRows.length ? bodyRows : [emptyRow])],
          },
          layout: {
            fillColor: (rowIndex: number) => {
              if (rowIndex === 0) return `#${BRAND_DARK}`;
              return rowIndex % 2 === 0 ? `#${BAND}` : null;
            },
            hLineWidth: (i: number) => (i <= 1 ? 1 : 0.5),
            vLineWidth: () => 0.5,
            hLineColor: (i: number) => (i <= 1 ? `#${BRAND_DARK}` : `#${BORDER}`),
            vLineColor: () => `#${BORDER}`,
            paddingTop: () => 6,
            paddingBottom: () => 6,
            paddingLeft: () => 6,
            paddingRight: () => 6,
          },
        },
      ],
      footer: (currentPage: number, pageCount: number) => ({
        columns: [
          { text: options.title || 'Report', style: 'footer', margin: [24, 0, 0, 0] },
          {
            text: `Page ${currentPage} of ${pageCount}`,
            style: 'footer',
            alignment: 'right',
            margin: [0, 0, 24, 0],
          },
        ],
      }),
      styles: {
        title: { fontSize: 16, bold: true, color: `#${BRAND_DARK}` },
        subtitle: { fontSize: 10, color: `#${MUTED}`, margin: [0, 3, 0, 0] },
        meta: { fontSize: 9, color: `#${MUTED}` },
        tableHeader: { bold: true, fontSize: 10, color: '#ffffff' },
        tableCell: { fontSize: 9, color: `#${BRAND_DARK}` },
        footer: { fontSize: 8, color: `#${MUTED}` },
      },
    };

    pdfMake.createPdf(docDef).download(fileName);
  }


  private async exportToWord(
    data: any[],
    columns: any[],
    fileName: string,
    options: ExportOptions
  ): Promise<void> {
    const {
      Document, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType, AlignmentType,
    } = await import('docx');
    const FileSaver = (await import('file-saver')) as any;
    const saveAs = (FileSaver.default ?? FileSaver).saveAs;

    const numCols = columns.length;

    let pageSize: 'A4' | 'A3' | 'A2' = 'A4';
    if (numCols > 5 && numCols <= 12) pageSize = 'A3';
    else if (numCols > 12) pageSize = 'A2';

    const isLandscape = numCols > 6;

    const header = new TableRow({
      tableHeader: true,
      children: columns.map(c =>
        new TableCell({
          children: [
            new Paragraph({
              children: [new TextRun({ text: c.label, bold: true, size: 20, color: 'FFFFFF' })],
            }),
          ],
          shading: { fill: BRAND_DARK },
          margins: { top: 100, bottom: 100, left: 100, right: 100 },
        })
      ),
    });

    const rows = data.map((item, index) =>
      new TableRow({
        children: columns.map(c =>
          new TableCell({
            children: [
              new Paragraph({
                children: [new TextRun({ text: String(item[c.label] ?? ''), size: 19 })],
              }),
            ],
            ...(index % 2 === 1 ? { shading: { fill: BAND } } : {}),
            margins: { top: 80, bottom: 80, left: 100, right: 100 },
          })
        ),
      })
    );

    const table = new Table({
      rows: [header, ...rows],
      width: { size: 100, type: WidthType.PERCENTAGE },
    });

    const doc = new Document({
      sections: [{
        properties: {
          page: {
            size: {
              orientation: isLandscape ? 'landscape' : 'portrait',
              width: this.getWordPageWidth(pageSize, isLandscape),
              height: this.getWordPageHeight(pageSize, isLandscape),
            },
            margin: { top: 720, bottom: 720, left: 720, right: 720 },
          },
        },
        children: [
          new Paragraph({
            children: [
              new TextRun({ text: options.title || 'Report', bold: true, size: 32, color: BRAND_DARK }),
            ],
            spacing: { after: 80 },
          }),
          ...(options.subtitle
            ? [new Paragraph({
                children: [new TextRun({ text: options.subtitle, italics: true, size: 20, color: MUTED })],
                spacing: { after: 60 },
              })]
            : []),
          new Paragraph({
            children: [
              new TextRun({
                text: `Generated on ${this.generatedOn()}  •  ${data.length} record${data.length === 1 ? '' : 's'}`,
                size: 18,
                color: MUTED,
              }),
            ],
            spacing: { after: 240 },
          }),
          table,
          new Paragraph({
            children: [new TextRun({ text: '', size: 2 })],
            alignment: AlignmentType.CENTER,
          }),
        ],
      }],
    });

    const blob = await Packer.toBlob(doc);
    saveAs(blob, fileName);
  }


 getWordPageWidth(size: 'A4' | 'A3' | 'A2', landscape: boolean): number {
  const mmToTwip = (mm: number) => (mm * 56.7); // 1mm = 56.7 twips
  const sizes = {
    A4: { width: 210, height: 297 },
    A3: { width: 297, height: 420 },
    A2: { width: 420, height: 594 },
  };
  const s = sizes[size];
  return mmToTwip(landscape ? s.height : s.width);
}

 getWordPageHeight(size: 'A4' | 'A3' | 'A2', landscape: boolean): number {
  const mmToTwip = (mm: number) => (mm * 56.7);
  const sizes = {
    A4: { width: 210, height: 297 },
    A3: { width: 297, height: 420 },
    A2: { width: 420, height: 594 },
  };
  const s = sizes[size];
  return mmToTwip(landscape ? s.width : s.height);
}


}
