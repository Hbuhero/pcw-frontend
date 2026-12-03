import {CHANNELS} from '../message-templates/message-template.model';

export type SendStatus = 'PENDING' | 'SENT' | 'FAILED' | 'SKIPPED';
export interface SentMessage {
  uid: string; createdAt: string; channel: string; category: string; categoryName: string | null; status: SendStatus; title: string; subject: string;
  message: string; url: string; emailTo: string; phoneTo: string; fullName: string; attempts: number; remarks: string; sentTime: string | null;
  isRedacted: boolean; receiverName: string | null;
}
export interface SentMessageDetailData { message: SentMessage; canResend: boolean; }

export const SEND_STATUS: Record<SendStatus, {label: string; tone: string}> = {
  PENDING: {label: 'Waiting', tone: 'amber'}, SENT: {label: 'Sent', tone: 'green'}, FAILED: {label: 'Failed', tone: 'rose'}, SKIPPED: {label: 'Skipped', tone: 'neutral'},
};
export const outcome = (m: SentMessage): {label: string; tone: string} => SEND_STATUS[m.status] ?? {label: m.status, tone: 'neutral'};
export const channelLabel = (channel: string): string => CHANNELS.find(c => c.value === channel)?.label ?? channel;
export const address = (m: SentMessage): string => m.channel === 'SMS' ? m.phoneTo : m.channel === 'EMAIL' ? m.emailTo : '';
