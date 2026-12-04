import gql from 'graphql-tag';
import {basePageableGraphqlField} from '../../base.graphql';

export const ENDPOINT_LOG_FIELDS = `uid requestId kind operationName method path userEmail statusCode level durationMs errorType errorMessage
  isResolved resolvedAt resolutionNote createdAt resolvedByName`;

export const ENDPOINT_LOGS_PAGE = gql`query EndpointLogsPage($searchDto: SearchDataDto!, $filtering: EndpointLogFilterInput) {
  getEndpointLogsPageable(searchDto: $searchDto, filtering: $filtering) {
    status code message content { ${ENDPOINT_LOG_FIELDS} traceback variables } page { ${basePageableGraphqlField} }
  }
}`;

export const RESOLVE_ENDPOINT_ERROR = gql`mutation ResolveEndpointError($uid: UUID!, $note: String) {
  resolveEndpointError(uid: $uid, note: $note) { status code message data { ${ENDPOINT_LOG_FIELDS} traceback variables } }
}`;

export const RESOLVE_SIMILAR_ENDPOINT_ERRORS = gql`mutation ResolveSimilarEndpointErrors($uid: UUID!, $note: String) {
  resolveSimilarEndpointErrors(uid: $uid, note: $note) { status code message data { resolved } }
}`;

export const REOPEN_ENDPOINT_ERROR = gql`mutation ReopenEndpointError($uid: UUID!) {
  reopenEndpointError(uid: $uid) { status code message data { ${ENDPOINT_LOG_FIELDS} traceback variables } }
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
