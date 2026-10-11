import {Routes} from '@angular/router';
import {EaShellComponent} from './shell/ea-shell.component';
import {HomePage} from './pages/home.page';
import {NotFoundPage} from './pages/status.pages';

/**
 * The eAttendance dashboard shell. One landing (empty by design) plus room for feature modules:
 * add child routes under `path: ''` and register matching sidebar items in EaNavigationService.
 */
export const EA_SHELL_ROUTE: Routes = [
  {
    path: '',
    component: EaShellComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        component: HomePage,
        data: {kicker: 'WELCOME', title: 'Your desk', sub: 'A fresh eAttendance shell, ready for your modules', navKey: 'home'},
        title: 'eAttendance',
      },
      {path: '**', component: NotFoundPage, title: 'Not found · eAttendance'},
    ],
  },
];