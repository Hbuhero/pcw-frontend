import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {BeforeLoginGuard} from './guards/before-login.guard';
import {AfterLoginGuard} from './guards/after-login.guard';
import {PCW_SHELL_ROUTE, PCW_DEVELOPMENT_ROUTE} from './pcw/pcw.routes';
import {LoginPage} from './pcw/pages/login.page';
import {NotFoundPage} from './pcw/pages/status.pages';

const routes: Routes = [
  {path: 'login', component: LoginPage, canActivate: [BeforeLoginGuard], title: 'Sign in · Portico Construction Works'},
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
