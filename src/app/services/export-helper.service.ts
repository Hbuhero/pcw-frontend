import { inject, Injectable } from '@angular/core';
import { DynamicModalServiceService } from './modal-service';

export interface TopbarOption {
  label: string;
  value?: any;
}

export type ExportType = 'pdf' | 'excel' | 'csv';

@Injectable({
  providedIn: 'root'
})
export class ExportHelperService {
  private modalService = inject(DynamicModalServiceService)

  private exportConfigMap: Record<ExportType, {icon: string; title: string; description: string; theme: 'confirmation' | 'verify'}> = {
    pdf: {
      icon: 'file',
      title: 'Export this report as PDF?',
      description: 'The file covers your current scope only and is recorded in the audit log.',
      theme: 'confirmation'
    },
    excel: {
      icon: 'download',
      title: 'Export this report to Excel?',
      description: 'The file covers your current scope only and is recorded in the audit log.',
      theme: 'verify'
    },
    csv: {
      icon: 'download',
      title: 'Export this report as CSV?',
      description: 'The file covers your current scope only and is recorded in the audit log.',
      theme: 'confirmation'
    }
  };

  async confirmExport(option: TopbarOption) {
    const type = option.value as ExportType;
    const config = this.exportConfigMap[type];

    if (!config) return false;

    return await this.modalService.open({
      icon: config.icon,
      title: config.title,
      description: config.description,
      acceptLabel: 'Export',
      declineLabel: 'Cancel',
      theme: config.theme
    });
  }
}
