export interface SmsGateway {
  id?: string;
  uid: string;
  name: string;
  provider: string;
  apiUrl: string;
  senderId: string;
  systemId: string;
  serviceCode: string;
  username: string;
  isDefault: boolean;
  hasApiKey: boolean;
  isReady: boolean;
  envFallbacks: string[];
  missingSettings: string[];
}

export interface SmsProvider {
  key: string;
  name: string;
  requiredSettings: string[];
}
