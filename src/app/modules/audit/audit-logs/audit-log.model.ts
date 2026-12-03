export interface AuditLog {
  uid: string; actorUid: string | null; actorEmail: string; actorName: string; action: string; entity: string; appLabel: string; modelName: string;
  objectUid: string | null; objectRepr: string; changes: unknown; requestId: string; ipAddress: string | null; userAgent: string; createdAt: string;
}
