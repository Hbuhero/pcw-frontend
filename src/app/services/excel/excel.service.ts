import { Injectable } from '@angular/core';
import { TableColumn } from '../../shared/interfaces/table.interface';
import { Workbook }  from 'exceljs';
import * as FileSaver from 'file-saver';

@Injectable({
  providedIn: 'root'
})
export class ExcelService {

  async exportExcel(data: any[], columns: TableColumn[], fileName = 'Report', sheetName = 'data') {
    let workbook = new Workbook();
    let worksheet = workbook.addWorksheet(sheetName);
    worksheet.columns = columns?.filter(c => c?.keyword != '')?.map(c => {
      return {
        header: c?.title,
        key: c?.keyword,
        width: 15,
        style: {
          alignment: { wrapText: true, vertical: 'middle' }
        }
      }
    });

    data.forEach((e) => worksheet.addRow(e, 'n'));

    workbook.xlsx.writeBuffer().then((data) => {
      let blob = new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
      FileSaver.saveAs(blob, fileName + '.xlsx');
    });
  }

}
