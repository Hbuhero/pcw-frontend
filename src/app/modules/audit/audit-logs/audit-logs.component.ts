import {Component, inject, ViewChild} from '@angular/core';
import * as _ from 'lodash';
import {map} from 'rxjs/operators';
import {SharedModule} from '../../../shared/shared.module';
import {DataTablePageableComponent} from '../../../shared/components/tables/data-table-pageable/data-table-pageable.component';
import {initializedPageableParameter, SearchCombinationType, SearchDataDtoInput} from '../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType, TableFilter} from '../../../shared/interfaces/table.interface';
import {saveBase64} from '../../../shared/helpers/format';
import {GraphqlService} from '../../../services/graphql.service';
import {NotificationService} from '../../../services/notification.service';
import {SettingsService} from '../../../services/settings.service';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {AUDIT_LOGS_PAGE, AUDITED_ENTITIES, EXPORT_AUDIT_LOGS} from '../../../store/entities/audit-log/audit-log.graphql';
import {AUDIT_ACTION_OPTIONS, AuditLog, AuditLogMapFunc, AuditLogSearch} from '../../../store/entities/audit-log/audit-log.model';
import {AuditLogDetailComponent} from './audit-log-detail/audit-log-detail.component';

/** The system-wide change trail, with each entry's field diff and the record's full history. */
@Component({
  selector: 'audit-logs',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './audit-logs.component.html',
  styleUrl: './audit-logs.component.scss',
})
export class AuditLogsComponent {
  private readonly graphqlService = inject(GraphqlService);
  private readonly notificationService = inject(NotificationService);
  private readonly settingsService = inject(SettingsService);
  @ViewChild(DataTablePageableComponent) table?: DataTablePageableComponent;

  title = 'Change Log';
  exportPermission = ['can_export_audit_logs'];
  exportFormats = [{value: 'EXCEL', name: 'Excel'}, {value: 'CSV', name: 'CSV'}, {value: 'PDF', name: 'PDF'}];
  exporting = false;
  query = AUDIT_LOGS_PAGE;
  mapFunction = AuditLogMapFunc;
  searchFields = AuditLogSearch;
  searchDto: SearchDataDtoInput = {pageableParam: initializedPageableParameter, searchCombinationType: SearchCombinationType.OR};
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;
  storeEntity: StoreItemEntity = StoreItemEntity.auditLog;

  // keys match the backend `AuditLogFilterInput` (getAuditLogsPageable)
  filters: TableFilter[] = [
    {
      key: 'entity', label: 'Record type', allLabel: 'Any',
      options: this.graphqlService.queryObservable({query: AUDITED_ENTITIES})
        .pipe(map(({data}: any) => (Array.isArray(data?.getAuditedEntities) ? data.getAuditedEntities as string[] : []).map(entity => ({value: entity, name: entity})))),
    },
    {key: 'action', label: 'Action', allLabel: 'Any', options: AUDIT_ACTION_OPTIONS},
  ];

  tableColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'createdAt', title: 'When', type: TableColumnType.date, sortableColumn: 'createdAt'},
    {keyword: 'modBy', title: 'By'},
    {keyword: 'ipAddress', title: 'IP Address'},
    {keyword: 'modAction', title: 'Action', sortableColumn: 'action'},
    {keyword: 'modRecord', title: 'Record'},
    {keyword: 'entity', title: 'Record Type', sortableColumn: 'entity'},
  ];

  onView(log: AuditLog): void {
    this.settingsService.openDialogModal({component: AuditLogDetailComponent, width: '640px', data: log});
  }

  async onExport(format: string): Promise<void> {
    this.exporting = true;
    try {
      const response: any = await this.graphqlService.query({
        query: EXPORT_AUDIT_LOGS,
        variables: {format, filtering: _.omitBy(this.table?.filterValues ?? {}, _.isNil)},
      });
      const result = response?.data?.exportAuditLogs;
      if (result?.status && result?.data) {
        saveBase64(result.data.contentBase64, result.data.fileName, result.data.mimeType);
      } else {
        this.notificationService.errorMessage(result?.message || 'The export could not be prepared.');
      }
    } finally {
      this.exporting = false;
    }
  }
}
