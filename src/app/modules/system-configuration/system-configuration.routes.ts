import {inject} from '@angular/core';
import {CanActivateFn, Router, Routes} from '@angular/router';
import {permissionGuard} from '../../guards/permission.guard';
import {AccessService} from '../../services/access.service';
import {CONFIGURATION_PERMISSIONS, CONFIGURATION_SECTIONS, ConfigurationSection, sectionAllowed} from './sections';

/** The bare address opens the first section this person may see. */
const firstSection: CanActivateFn = async () => {
  const access = inject(AccessService); await access.ensureLoaded();
  const first = CONFIGURATION_SECTIONS.find(s => sectionAllowed(s, p => access.canAny(p)));
  return inject(Router).createUrlTree(first ? ['/admin/system-configuration', first.path] : ['/not-allowed']);
};

const section = (path: string): ConfigurationSection => CONFIGURATION_SECTIONS.find(s => s.path === path)!;
const child = (path: string, load: Routes[number]['loadComponent'], extra: Partial<Routes[number]> = {}): Routes[number] => {
  const s = section(path);
  return {path, loadComponent: load, canActivate: [permissionGuard], title: `${s.title} · Portico`,
    ...extra, data: {title: 'System configuration', navKey: 'system-settings', permission: s.permission, ...extra.data}};
};

/** /admin/system-configuration/** */
export const SYSTEM_CONFIGURATION_ROUTES: Routes = [
  {
    path: '', loadComponent: () => import('./system-configuration.page').then(m => m.SystemConfigurationPage),
    canActivate: [permissionGuard], data: {title: 'System configuration', navKey: 'system-settings', permission: CONFIGURATION_PERMISSIONS},
    children: [
      {path: '', pathMatch: 'full', canActivate: [firstSection], children: []},
      child('settings', () => import('./settings/system-settings.page').then(m => m.SystemSettingsPage)),
      child('currencies', () => import('./register.page').then(m => m.RegisterPage), {
        data: {register: 'currencies'}, canDeactivate: [(component: {canLeave: () => Promise<boolean>}) => component.canLeave()],
      }),
      child('email', () => import('./messaging/email-servers.page').then(m => m.EmailServersPage)),
      child('sms', () => import('./messaging/sms-gateways.page').then(m => m.SmsGatewaysPage)),
      child('templates', () => import('./messaging/message-templates.page').then(m => m.MessageTemplatesPage)),
      child('messages', () => import('./messaging/sent-messages.page').then(m => m.SentMessagesPage)),
      child('directory', () => import('./directory/company-directory.page').then(m => m.CompanyDirectoryPage)),
      child('attachments', () => import('./files/attachment-rules.page').then(m => m.AttachmentRulesPage)),
      child('files', () => import('./files/all-files.page').then(m => m.AllFilesPage)),
    ],
  },
];
