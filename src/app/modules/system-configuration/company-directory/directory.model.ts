export interface Directory {
  uid: string; name: string; ldapUrl: string; bindDn: string; searchBase: string; emailAttribute: string; emailDomain: string;
  isActive: boolean; hasBindPassword: boolean; defaultRole: {uid: string; name: string} | null;
}
export interface DirectoryFormData { directory: Directory | null; roles: Array<{uid: string; name: string}>; }
