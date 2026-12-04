export interface EmailServer {
  id?: string;
  uid: string;
  name: string;
  host: string;
  port: number;
  username: string;
  useTls: boolean;
  useSsl: boolean;
  verifyTls: boolean;
  fromEmail: string;
  fromName: string;
  isDefault: boolean;
  hasPassword: boolean;
}

export type EmailSecurity = 'tls' | 'ssl' | 'none';

export const EMAIL_SECURITY_OPTIONS = [
  {value: 'tls', name: 'TLS (port 587)'}, {value: 'ssl', name: 'SSL (port 465)'}, {value: 'none', name: 'None'},
];

export function emailSecurity(server?: EmailServer | null): EmailSecurity {
  return server ? (server.useSsl ? 'ssl' : server.useTls ? 'tls' : 'none') : 'tls';
}
