export interface EmailServer {
  uid: string; name: string; host: string; port: number; username: string; useTls: boolean; useSsl: boolean; verifyTls: boolean;
  fromEmail: string; fromName: string; isDefault: boolean; hasPassword: boolean;
}
