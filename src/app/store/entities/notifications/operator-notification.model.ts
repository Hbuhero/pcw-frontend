export enum OperatorNotificationRecipientType {
  TOUR_COMPANIES = 'TOUR_COMPANIES',
  TOUR_GUIDES = 'TOUR_GUIDES',
  ACCOMMODATIONS = 'ACCOMMODATIONS',
  FOOD_ESTABLISHMENTS = 'FOOD_ESTABLISHMENTS',
  TRANSPORTERS = 'TRANSPORTERS',
  PROFESSIONAL_SERVICE_PROVIDERS = 'PROFESSIONAL_SERVICE_PROVIDERS',
  CHEFS = 'CHEFS',
  CONSULTANTS = 'CONSULTANTS',
  PHOTOGRAPHERS = 'PHOTOGRAPHERS',
  ALL_OPERATORS = 'ALL_OPERATORS',
}

export enum OperatorNotificationAudienceMode {
  SPECIFIC_USER = 'SPECIFIC_USER',
  CEOS_ONLY = 'CEOS_ONLY',
  ALL_RECIPIENTS = 'ALL_RECIPIENTS',
}

/**
 * The API also accepts PUSH, but the portal deliberately does not offer it yet.
 */
export enum OperatorNotificationChannel {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  WHATSAPP = 'WHATSAPP',
}

export interface BulkOperatorEmailInput {
  recipientType: OperatorNotificationRecipientType;
  subject: string;
  message: string;
  audienceMode: OperatorNotificationAudienceMode;
  title?: string | null;
  targetUserUuid?: string | null;
  notificationTypes?: OperatorNotificationChannel[] | null;
}

export interface BulkOperatorEmailResult {
  recipientType?: string;
  subject?: string;
  title?: string;
  audienceMode?: string;
  notificationTypes?: string[];
  totalRecipients?: number;
  queuedRecipients?: number;
  skippedRecipients?: number;
  campaignUuid?: string;
  taskId?: string;
}

export const RECIPIENT_TYPE_OPTIONS: {
  value: OperatorNotificationRecipientType;
  label: string;
  hint: string;
}[] = [
  {
    value: OperatorNotificationRecipientType.ALL_OPERATORS,
    label: 'All operators',
    hint: 'Everyone registered as a service provider',
  },
  {
    value: OperatorNotificationRecipientType.TOUR_COMPANIES,
    label: 'Tour companies',
    hint: 'Registered tour operating companies',
  },
  {
    value: OperatorNotificationRecipientType.TOUR_GUIDES,
    label: 'Tour guides',
    hint: 'Licensed and verified guides',
  },
  {
    value: OperatorNotificationRecipientType.ACCOMMODATIONS,
    label: 'Accommodations',
    hint: 'Hotels, lodges and camps',
  },
  {
    value: OperatorNotificationRecipientType.FOOD_ESTABLISHMENTS,
    label: 'Food establishments',
    hint: 'Restaurants and food services',
  },
  {
    value: OperatorNotificationRecipientType.TRANSPORTERS,
    label: 'Transporters',
    hint: 'Car rental and transport providers',
  },
  {
    value: OperatorNotificationRecipientType.PROFESSIONAL_SERVICE_PROVIDERS,
    label: 'Professional service providers',
    hint: 'All registered professionals',
  },
  {
    value: OperatorNotificationRecipientType.CHEFS,
    label: 'Chefs',
    hint: 'Registered chefs',
  },
  {
    value: OperatorNotificationRecipientType.CONSULTANTS,
    label: 'Consultants',
    hint: 'Registered consultants',
  },
  {
    value: OperatorNotificationRecipientType.PHOTOGRAPHERS,
    label: 'Photographers',
    hint: 'Registered photographers',
  },
];

export const AUDIENCE_MODE_OPTIONS: {
  value: OperatorNotificationAudienceMode;
  label: string;
  hint: string;
  icon: string;
}[] = [
  {
    value: OperatorNotificationAudienceMode.ALL_RECIPIENTS,
    label: 'Everyone',
    hint: 'Every contact in the selected group',
    icon: 'groups',
  },
  {
    value: OperatorNotificationAudienceMode.CEOS_ONLY,
    label: 'CEOs only',
    hint: 'Only the principal contact of each business',
    icon: 'badge',
  },
  {
    value: OperatorNotificationAudienceMode.SPECIFIC_USER,
    label: 'One person',
    hint: 'A single recipient, chosen by their user ID',
    icon: 'person',
  },
];

export const CHANNEL_OPTIONS: {
  value: OperatorNotificationChannel;
  label: string;
  icon: string;
}[] = [
  { value: OperatorNotificationChannel.EMAIL, label: 'Email', icon: 'mail' },
  { value: OperatorNotificationChannel.SMS, label: 'SMS', icon: 'sms' },
  {
    value: OperatorNotificationChannel.WHATSAPP,
    label: 'WhatsApp',
    icon: 'chat',
  },
];

export function humanizeEnum(value?: string | null): string {
  if (!value) return '';
  return value
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export interface OperatorNotificationCampaign {
  campaignUuid?: string;
  recipientType?: string;
  audienceMode?: string;
  notificationTypes?: string[];
  status?: string;
  totalRecipients?: number;
  publishedRecipients?: number;
  failedRecipients?: number;
  skippedRecipients?: number;
  createdAt?: string;
  completedAt?: string;
  requestedByUserUuid?: string;
}

export interface OperatorNotificationDashboard {
  totalCampaigns: number;
  totalTargetedRecipients: number;
  totalPublishedRecipients: number;
  totalFailedRecipients: number;
  totalSkippedRecipients: number;
  successRate: number;
  recentCampaigns: OperatorNotificationCampaign[];
}

export interface OperatorNotificationDashboardFilter {
  searchTerm?: string | null;
  recipientType?: OperatorNotificationRecipientType | null;
  audienceMode?: OperatorNotificationAudienceMode | null;
  timeRange?: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY' | null;
  startDate?: string | null;
  endDate?: string | null;
  pageNumber?: number | null;
  itemsPerPage?: number | null;
  limit?: number | null;
}

/** Campaign delivery states, normalised so the UI can colour them consistently. */
export function campaignStatusTone(status?: string): 'done' | 'running' | 'failed' | 'idle' {
  const value = (status || '').toUpperCase();
  if (['COMPLETED', 'COMPLETE', 'SUCCESS', 'SENT', 'DONE'].includes(value)) return 'done';
  if (['FAILED', 'ERROR', 'CANCELLED'].includes(value)) return 'failed';
  if (['PENDING', 'QUEUED', 'PROCESSING', 'RUNNING', 'IN_PROGRESS'].includes(value)) return 'running';
  return 'idle';
}

export interface OperatorNotificationHistoryItem {
  campaignUuid?: string;
  recipientType?: string;
  audienceMode?: string;
  notificationTypes?: string[];
  subject?: string;
  title?: string;
  message?: string;
  status?: string;
  totalRecipients?: number;
  queuedRecipients?: number;
  publishedRecipients?: number;
  failedRecipients?: number;
  skippedRecipients?: number;
  requestedByUserUuid?: string;
  targetUserUuid?: string;
  createdAt?: string;
  startedAt?: string;
  completedAt?: string;
  errorSummary?: string;
}

export interface OperatorNotificationHistoryFilter {
  searchTerm?: string | null;
  recipientType?: OperatorNotificationRecipientType | null;
  audienceMode?: OperatorNotificationAudienceMode | null;
  status?: string | null;
  timeRange?: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY' | null;
  pageNumber?: number | null;
  itemsPerPage?: number | null;
}
