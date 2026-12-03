export interface EndpointLog {
  uid: string; requestId: string; kind: string; operationName: string; method: string; path: string; userEmail: string; statusCode: number;
  level: string; durationMs: number; errorType: string; errorMessage: string; traceback: string; variables: unknown; isResolved: boolean;
  resolvedAt: string | null; resolutionNote: string; createdAt: string; resolvedByName: string | null;
}

export interface EndpointErrorDetailData {
  log: EndpointLog;
  canManage: boolean;
}
