import {Option} from '../../../shared/components/dynamic-forms-components/field.interface';

export type Channel = 'EMAIL' | 'SMS' | 'INAPP';

export interface MessageTemplate {
  id?: string;
  uid: string;
  name: string;
  category: string;
  categoryName: string | null;
  channel: Channel;
  subject: string;
  body: string;
  isActive: boolean;
}

export interface MessageCategory {
  code: string;
  name: string;
  description: string;
  mandatory: boolean;
  sensitive: boolean;
}

export const CHANNEL_OPTIONS: Option[] = [{value: 'EMAIL', name: 'Email'}, {value: 'SMS', name: 'Text message'}, {value: 'INAPP', name: 'In the app'}];

export const channelLabel = (channel: string): string => CHANNEL_OPTIONS.find(c => c.value === channel)?.name ?? channel;
