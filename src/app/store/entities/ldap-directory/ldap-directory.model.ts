export interface LdapDirectory {
  id?: string;
  uid: string;
  name: string;
  ldapUrl: string;
  bindDn: string;
  searchBase: string;
  emailAttribute: string;
  emailDomain: string;
  isActive: boolean;
  hasBindPassword: boolean;
  defaultRole: {uid: string; name: string} | null;
}
