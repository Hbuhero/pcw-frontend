import {Routes} from '@angular/router';

const section = (title: string) => ({title: 'My account', navKey: 'profile', section: title});

/** /admin/profile/** — the paths match the backend's deep links (apps/notifications/routes.py). */
export const ACCOUNT_ROUTES: Routes = [
  {
    path: '', loadComponent: () => import('./account.page').then(m => m.AccountPage),
    children: [
      {path: '', loadComponent: () => import('./my-profile/my-profile.page').then(m => m.MyProfilePage), title: 'My profile · Portico', data: section('Profile')},
      {path: 'security', loadComponent: () => import('./security/security.page').then(m => m.SecurityPage), title: 'Security · Portico', data: section('Security')},
      {path: 'activity', loadComponent: () => import('./activity/activity.page').then(m => m.ActivityPage), title: 'Activity · Portico', data: section('Activity')},
      {path: 'preferences', loadComponent: () => import('./preferences/preferences.page').then(m => m.PreferencesPage), title: 'Notification preferences · Portico', data: section('Notifications')},
    ],
  },
];
