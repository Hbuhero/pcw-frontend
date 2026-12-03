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
    path: '', loadComponent: () => import('./system-configuration.component').then(m => m.SystemConfigurationComponent),
    canActivate: [permissionGuard], data: {title: 'System configuration', navKey: 'system-settings', permission: CONFIGURATION_PERMISSIONS},
    children: [
      {path: '', pathMatch: 'full', canActivate: [firstSection], children: []},
      child('settings', () => import('./system-settings/system-settings.component').then(m => m.SystemSettingsComponent)),
      child('currencies', () => import('./register/register.component').then(m => m.RegisterComponent), {
        data: {register: 'currencies'}, canDeactivate: [(component: {canLeave: () => Promise<boolean>}) => component.canLeave()],
      }),
      child('email', () => import('./email-servers/email-servers.component').then(m => m.EmailServersComponent)),
      child('sms', () => import('./sms-gateways/sms-gateways.component').then(m => m.SmsGatewaysComponent)),
      child('templates', () => import('./message-templates/message-templates.component').then(m => m.MessageTemplatesComponent)),
      child('messages', () => import('./sent-messages/sent-messages.component').then(m => m.SentMessagesComponent)),
      child('directory', () => import('./company-directory/company-directory.component').then(m => m.CompanyDirectoryComponent)),
      child('attachments', () => import('./attachment-rules/attachment-rules.component').then(m => m.AttachmentRulesComponent)),
      child('files', () => import('./all-files/all-files.component').then(m => m.AllFilesComponent)),
    ],
  },
];
