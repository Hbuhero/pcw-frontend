import {Routes} from '@angular/router';

const section = (title: string) => ({title: 'My account', navKey: 'profile', section: title});

/** /admin/profile/** — the paths match the backend's deep links (apps/notifications/routes.py). */
export const ACCOUNT_ROUTES: Routes = [
  {
    path: '', loadComponent: () => import('./account.component').then(m => m.AccountComponent),
    children: [
      {path: '', loadComponent: () => import('./my-profile/my-profile.component').then(m => m.MyProfileComponent), title: 'My profile · Portico', data: section('Profile')},
      {path: 'security', loadComponent: () => import('./security/security.component').then(m => m.SecurityComponent), title: 'Security · Portico', data: section('Security')},
      {path: 'activity', loadComponent: () => import('./activity/activity.component').then(m => m.ActivityComponent), title: 'Activity · Portico', data: section('Activity')},
      {path: 'preferences', loadComponent: () => import('./preferences/preferences.component').then(m => m.PreferencesComponent), title: 'Notification preferences · Portico', data: section('Notifications')},
    ],
  },
];
