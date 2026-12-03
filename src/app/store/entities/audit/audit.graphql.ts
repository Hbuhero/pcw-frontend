import gql from 'graphql-tag';

export const AUDIT_LOG_FIELDS = `uid actorUid actorEmail actorName action entity appLabel modelName objectUid objectRepr changes requestId ipAddress userAgent createdAt`;

export const AUDIT_STATS = gql`query AuditStats {
  getAuditStats { status code message data { actionsToday actionsTotal actorsToday loginsToday failedLoginsToday errorsToday unresolvedErrors } }
}`;
export const AUDIT_LOGS_PAGE = gql`query AuditLogsComponent($searchDto: SearchDataDto!, $filtering: AuditLogFilterInput) {
  getAuditLogsPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { ${AUDIT_LOG_FIELDS} } page { number totalElements numberOfPages }
  }
}`;
export const AUDITED_ENTITIES = gql`query AuditedEntities { getAuditedEntities }`;
export const EXPORT_AUDIT_LOGS = gql`query ExportAuditLogs($format: TableExportFormatChoices!, $filtering: AuditLogFilterInput) {
  exportAuditLogs(format: $format, filtering: $filtering) { status code message data { fileName mimeType contentBase64 } }
}`;
export const RECORD_HISTORY = gql`query RecordHistory($entity: String!, $objectUid: UUID!) {
  getRecordHistory(entity: $entity, objectUid: $objectUid) { status code message dataList { ${AUDIT_LOG_FIELDS} } }
}`;

export const LOGIN_HISTORY_PAGE = gql`query LoginHistoryPage($searchDto: SearchDataDto!, $filtering: LoginHistoryFilterInput) {
  getLoginHistoryPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { id loggedInAt ipAddress browser os device provider isNewDevice userUid userName userEmail label }
    page { number totalElements numberOfPages }
  }
}`;
export const AUTH_EVENTS_PAGE = gql`query AuthEventsPage($searchDto: SearchDataDto!, $filtering: AuthenticationEventFilterInput) {
  getAuthenticationEventsPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { uid email eventType status ipAddress userAgent errorMessage metadata requestId createdAt userUid userName }
    page { number totalElements numberOfPages }
  }
}`;

export const ENDPOINT_LOG_FIELDS = `uid requestId kind operationName method path userEmail statusCode level durationMs errorType errorMessage
  isResolved resolvedAt resolutionNote createdAt resolvedByName`;
export const ENDPOINT_LOGS_PAGE = gql`query EndpointLogsPage($searchDto: SearchDataDto!, $filtering: EndpointLogFilterInput) {
  getEndpointLogsPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { ${ENDPOINT_LOG_FIELDS} traceback variables } page { number totalElements numberOfPages }
  }
}`;
export const RESOLVE_ENDPOINT_ERROR = gql`mutation ResolveEndpointError($uid: UUID!, $note: String) {
  resolveEndpointError(uid: $uid, note: $note) { status code message }
}`;
export const RESOLVE_SIMILAR_ENDPOINT_ERRORS = gql`mutation ResolveSimilarEndpointErrors($uid: UUID!, $note: String) {
  resolveSimilarEndpointErrors(uid: $uid, note: $note) { status code message data { resolved } }
}`;
export const REOPEN_ENDPOINT_ERROR = gql`mutation ReopenEndpointError($uid: UUID!) {
  reopenEndpointError(uid: $uid) { status code message }
}`;
export const ERROR_REPORT_RECIPIENTS = gql`query ErrorReportRecipients {
  getErrorReportRecipients { status code message dataList { uid userUid userName userEmail } }
}`;
export const SET_ERROR_REPORT_RECIPIENTS = gql`mutation SetErrorReportRecipients($userUids: [UUID]!) {
  setErrorReportRecipients(userUids: $userUids) { status code message }
}`;
export const SEND_ERROR_REPORT_NOW = gql`mutation SendErrorReportNow {
  sendErrorReportNow { status code message data { errors unresolved recipients sent } }
}`;
