import {SelectOption} from '../../../shared/interfaces/data.interfaces';

export type Channel = 'EMAIL' | 'SMS' | 'INAPP';
export interface MessageTemplate { uid: string; name: string; category: string; categoryName: string | null; channel: Channel; subject: string; body: string; isActive: boolean; }
export interface MessageCategory { code: string; name: string; description: string; mandatory: boolean; sensitive: boolean; }
export interface MessageTemplateFormData { template: MessageTemplate | null; categories: MessageCategory[]; }

export const CHANNELS: SelectOption<Channel>[] = [{value: 'EMAIL', label: 'Email'}, {value: 'SMS', label: 'Text message'}, {value: 'INAPP', label: 'In the app'}];
