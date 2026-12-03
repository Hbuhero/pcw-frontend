import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {BeforeLoginGuard} from './guards/before-login.guard';
import {AfterLoginGuard} from './guards/after-login.guard';
import {PCW_SHELL_ROUTE, PCW_DEVELOPMENT_ROUTE} from './app-routes.staff';
import {LoginPage} from './guest/login.page';
import {NotFoundPage} from './layout/status.pages';

const routes: Routes = [
  {path: 'login', component: LoginPage, canActivate: [BeforeLoginGuard], title: 'Sign in · Portico Construction Works'},
  {path: 'auth/forgot-password', canActivate: [BeforeLoginGuard], title: 'Reset your password · Portico',
    loadComponent: () => import('./guest/forgot-password.page').then(m => m.ForgotPasswordPage)},
  // The reset and invitation emails link here (backend PASSWORD_RESET_PATH); open whether or not someone is signed in.
  {path: 'auth/set-password/:token', title: 'Choose your password · Portico',
    loadComponent: () => import('./guest/set-password.page').then(m => m.SetPasswordPage)},
  {path: 'auth/complete', canActivate: [AfterLoginGuard], title: 'Finish signing in · Portico',
    loadComponent: () => import('./guest/complete-session.page').then(m => m.CompleteSessionPage)},
  // Old template addresses now land on the shell.
  {path: 'home', redirectTo: '', pathMatch: 'full'},
  {path: 'notifications', redirectTo: '', pathMatch: 'full'},
  ...PCW_DEVELOPMENT_ROUTE,
  ...PCW_SHELL_ROUTE,
  {path: '**', component: NotFoundPage, title: 'Not found · Portico Construction Works'},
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
