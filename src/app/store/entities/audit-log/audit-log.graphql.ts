import gql from 'graphql-tag';
import {basePageableGraphqlField} from '../../base.graphql';

export const AUDIT_LOG_FIELDS = `uid actorUid actorEmail actorName action entity appLabel modelName objectUid objectRepr changes requestId ipAddress userAgent createdAt`;

export const AUDIT_STATS = gql`query AuditStats {
  getAuditStats { status code message data { actionsToday actionsTotal actorsToday loginsToday failedLoginsToday errorsToday unresolvedErrors } }
}`;

export const AUDIT_LOGS_PAGE = gql`query AuditLogsComponent($searchDto: SearchDataDto!, $filtering: AuditLogFilterInput) {
  getAuditLogsPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { ${AUDIT_LOG_FIELDS} } page { ${basePageableGraphqlField} }
  }
}`;

export const AUDITED_ENTITIES = gql`query AuditedEntities { getAuditedEntities }`;

export const EXPORT_AUDIT_LOGS = gql`query ExportAuditLogs($format: TableExportFormatChoices!, $filtering: AuditLogFilterInput) {
  exportAuditLogs(format: $format, filtering: $filtering) { status code message data { fileName mimeType contentBase64 } }
}`;

export const RECORD_HISTORY = gql`query RecordHistory($entity: String!, $objectUid: UUID!) {
  getRecordHistory(entity: $entity, objectUid: $objectUid) { status code message dataList { ${AUDIT_LOG_FIELDS} } }
}`;
