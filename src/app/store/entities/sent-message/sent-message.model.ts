import {SearchFieldsDtoInput, SearchOperationType} from '../../../shared/interfaces/global-interfaces';
import {channelLabel} from '../message-template/message-template.model';

export type SendStatus = 'PENDING' | 'SENT' | 'FAILED' | 'SKIPPED';

export interface SentMessage {
  id?: string;
  uid: string;
  createdAt: string;
  channel: string;
  category: string;
  categoryName: string | null;
  status: SendStatus;
  title: string;
  subject: string;
  message: string;
  url: string;
  emailTo: string;
  phoneTo: string;
  fullName: string;
  attempts: number;
  remarks: string;
  sentTime: string | null;
  isRedacted: boolean;
  receiverName: string | null;
}

export const SEND_STATUS: Record<SendStatus, {label: string; tone: string}> = {
  PENDING: {label: 'Waiting', tone: 'amber'}, SENT: {label: 'Sent', tone: 'green'}, FAILED: {label: 'Failed', tone: 'rose'}, SKIPPED: {label: 'Skipped', tone: 'neutral'},
};

export const outcome = (m: SentMessage): {label: string; tone: string} => SEND_STATUS[m.status] ?? {label: m.status, tone: 'neutral'};
export const address = (m: SentMessage): string => m.channel === 'SMS' ? m.phoneTo : m.channel === 'EMAIL' ? m.emailTo : '';

export const SentMessageSearch: SearchFieldsDtoInput[] = [
  {fieldName: 'subject', searchType: SearchOperationType.Like},
  {fieldName: 'emailTo', searchType: SearchOperationType.Like},
  {fieldName: 'phoneTo', searchType: SearchOperationType.Like},
  {fieldName: 'fullName', searchType: SearchOperationType.Like},
];

export const SentMessageMapFunc = (m: SentMessage) => ({
  ...m,
  id: m?.id ?? m?.uid,
  modTo: m?.receiverName || m?.fullName || address(m) || '—',
  modAddress: address(m) || '—',
  modWhat: m?.subject || m?.title || '—',
  modChannel: channelLabel(m?.channel),
  modStatus: outcome(m).label,
});
