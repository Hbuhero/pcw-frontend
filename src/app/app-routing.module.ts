import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {BeforeLoginGuard} from './guards/before-login.guard';
import {AfterLoginGuard} from './guards/after-login.guard';
import {EA_SHELL_ROUTE} from './eattendance/ea.routes';
import {LoginPage} from './eattendance/pages/login.page';
import {NotFoundPage} from './eattendance/pages/status.pages';

const routes: Routes = [
  {path: 'login', component: LoginPage, canActivate: [BeforeLoginGuard], title: 'Sign in · eAttendance'},
  // Old template addresses now land on the shell.
  {path: 'home', redirectTo: '', pathMatch: 'full'},
  {path: 'overview', redirectTo: '', pathMatch: 'full'},
  {path: 'notifications', redirectTo: '', pathMatch: 'full'},
  ...EA_SHELL_ROUTE.map(route => ({...route })),
  {path: '**', component: NotFoundPage, title: 'Not found · eAttendance'},
];

@NgModule({
  imports: [
    RouterModule.forRoot(
      routes,
      {anchorScrolling: 'enabled', scrollPositionRestoration: 'disabled', onSameUrlNavigation: 'reload'}
    ),
  ],
  exports: [RouterModule],
})
export class AppRoutingModule {
}
