/**
 * The sections of /admin/system-configuration. One list drives the side menu, the default section
 * and the main navigation's permission, so they can't drift apart. Permissions are the ones the
 * backend checks on each section's first query; a list means any one of them is enough.
 */
export interface ConfigurationSection { path: string; title: string; sub: string; permission: string | string[]; }

export const CONFIGURATION_SECTIONS: ConfigurationSection[] = [
  {path: 'settings', title: 'System settings', sub: 'Sign-in, passwords and business rules', permission: ['can_view_system_settings', 'can_manage_system_settings']},
  {path: 'currencies', title: 'Currencies', sub: 'Codes, symbols and precision', permission: 'can_view_currencies'},
  {path: 'email', title: 'Email servers', sub: 'Where outgoing mail is sent from', permission: 'can_manage_notification_config'},
  {path: 'sms', title: 'SMS gateways', sub: 'Where text messages are sent from', permission: 'can_manage_notification_config'},
  {path: 'templates', title: 'Message templates', sub: 'The wording of emails, texts and alerts', permission: 'can_manage_notification_config'},
  {path: 'messages', title: 'Sent messages', sub: 'Delivery log; resend a message', permission: 'can_view_notifications'},
  {path: 'directory', title: 'Company directory', sub: 'Sign in with LDAP accounts', permission: 'can_view_ldap_config'},
  {path: 'attachments', title: 'Attachment rules', sub: 'Document types, file types and sizes', permission: 'can_view_attachment_settings'},
  {path: 'files', title: 'All files', sub: 'Every file people have uploaded', permission: 'can_view_all_attachments'},
];

/** Any permission that opens at least one section. */
export const CONFIGURATION_PERMISSIONS = [...new Set(CONFIGURATION_SECTIONS.flatMap(s => Array.isArray(s.permission) ? s.permission : [s.permission]))];

export function sectionAllowed(section: ConfigurationSection, canAny: (permissions: string[]) => boolean): boolean {
  return canAny(Array.isArray(section.permission) ? section.permission : [section.permission]);
}
