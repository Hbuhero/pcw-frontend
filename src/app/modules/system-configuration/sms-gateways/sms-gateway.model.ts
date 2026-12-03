export interface SmsGateway {
  uid: string; name: string; provider: string; apiUrl: string; senderId: string; systemId: string; serviceCode: string; username: string;
  isDefault: boolean; hasApiKey: boolean; isReady: boolean; envFallbacks: string[]; missingSettings: string[];
}
export interface SmsProvider { key: string; name: string; requiredSettings: string[]; }
export interface SmsGatewayFormData { gateway: SmsGateway | null; providers: SmsProvider[]; }
