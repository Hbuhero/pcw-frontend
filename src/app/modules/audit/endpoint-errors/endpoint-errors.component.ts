import {Component, inject} from '@angular/core';
import {SharedModule} from '../../../shared/shared.module';
import {initializedPageableParameter, SearchCombinationType, SearchDataDtoInput} from '../../../shared/interfaces/global-interfaces';
import {TableColumn, TableColumnType, TableFilter} from '../../../shared/interfaces/table.interface';
import {GraphqlService} from '../../../services/graphql.service';
import {NotificationService} from '../../../services/notification.service';
import {SettingsService} from '../../../services/settings.service';
import {StoreItemActions} from '../../../store/entities/store-item/store-item.actions';
import {StoreItemEntity} from '../../../store/entities/store-item/store-item.model';
import {ENDPOINT_LOGS_PAGE, SEND_ERROR_REPORT_NOW} from '../../../store/entities/endpoint-log/endpoint-log.graphql';
import {EndpointLog, EndpointLogMapFunc, EndpointLogSearch, REQUEST_KIND_OPTIONS} from '../../../store/entities/endpoint-log/endpoint-log.model';
import {EndpointErrorDetailComponent, EndpointErrorDetailData} from './endpoint-error-detail/endpoint-error-detail.component';
import {ReportRecipientsComponent} from './report-recipients/report-recipients.component';

/**
 * Unexpected server errors: what failed, for whom, and the traceback. People with
 * can_manage_endpoint_logs resolve them (one, or every error like it), reopen them, and choose who
 * gets the daily error report.
 */
@Component({
  selector: 'endpoint-errors',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './endpoint-errors.component.html',
  styleUrl: './endpoint-errors.component.scss',
})
export class EndpointErrorsComponent {
  private readonly graphqlService = inject(GraphqlService);
  private readonly notificationService = inject(NotificationService);
  private readonly settingsService = inject(SettingsService);

  title = 'Errors';
  managePermission = ['can_manage_endpoint_logs'];
  sending = false;
  query = ENDPOINT_LOGS_PAGE;
  mapFunction = EndpointLogMapFunc;
  searchFields = EndpointLogSearch;
  searchDto: SearchDataDtoInput = {pageableParam: initializedPageableParameter, searchCombinationType: SearchCombinationType.OR};
  upsertAction = StoreItemActions.upsertStoreItem;
  deleteAction = StoreItemActions.deleteStoreItem;
  storeEntity: StoreItemEntity = StoreItemEntity.endpointLog;

  // keys match the backend `EndpointLogFilterInput` (getEndpointLogsPageable)
  filters: TableFilter[] = [
    {key: 'isResolved', label: 'State', allLabel: 'Any', options: [{value: false, name: 'Open'}, {value: true, name: 'Resolved'}]},
    {key: 'kind', label: 'Kind', allLabel: 'Any', options: REQUEST_KIND_OPTIONS},
  ];

  tableColumns: TableColumn[] = [
    {keyword: '', title: 'SN', type: TableColumnType.index},
    {keyword: 'createdAt', title: 'When', type: TableColumnType.date, sortableColumn: 'createdAt'},
    {keyword: 'modError', title: 'Error'},
    {keyword: 'modOperation', title: 'Operation', sortableColumn: 'operationName'},
    {keyword: 'modUser', title: 'Signed In As'},
    {keyword: 'statusCode', title: 'Status', sortableColumn: 'statusCode'},
    {keyword: 'modState', title: 'State', sortableColumn: 'isResolved'},
  ];

  onView(log: EndpointLog): void {
    this.settingsService.openDialogModal({
      component: EndpointErrorDetailComponent,
      width: '720px',
      data: {log, entity: this.storeEntity} as EndpointErrorDetailData,
    });
  }

  onRecipients(): void {
    this.settingsService.openDialogModal({component: ReportRecipientsComponent, width: '560px'});
  }

  async onSendReport(): Promise<void> {
    this.sending = true;
    try {
      const response: any = await this.graphqlService.mutate({mutation: SEND_ERROR_REPORT_NOW});
      const result = response?.data?.sendErrorReportNow;
      if (result?.status) {
        const report = result?.data;
        this.notificationService.successMessage(report?.sent ? `Report sent to ${report.recipients} ${report.recipients === 1 ? 'person' : 'people'}.` : result?.message);
      } else {
        this.notificationService.errorMessage(result?.message);
      }
    } finally {
      this.sending = false;
    }
  }
}
