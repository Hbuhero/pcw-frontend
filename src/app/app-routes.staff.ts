import {Routes} from '@angular/router';
import {AfterLoginGuard} from './guards/after-login.guard';
import {MainLayoutComponent} from './shared/components/app-layout/main-layout/main-layout.component';
import {NotAllowedComponent} from './page/not-allowed/not-allowed.component';
import {NotFoundComponent} from './page/not-found/not-found.component';
import {backofficeGuard, operationsGuard} from './guards/landing.guards';
import {OPERATIONS_ROUTES} from './modules/operations/operations.routes';
import {MANAGEMENT_ROUTES} from './modules/management/management.routes';
import {ADMIN_ROUTES} from './app-routes.admin';

function children(): Routes {
  return [
    {path:'',pathMatch:'full',redirectTo:'dashboard'},
    {path:'overview',pathMatch:'full',redirectTo:'dashboard'},
    {path:'work-log',pathMatch:'full',redirectTo:'work-logs'},
    ...OPERATIONS_ROUTES,
    ...MANAGEMENT_ROUTES,
    ...ADMIN_ROUTES,
    {path:'not-allowed',component:NotAllowedComponent,title:'Not allowed · Portico',data:{title:'Not allowed'}},
    {path:'**',component:NotFoundComponent,title:'Not found · Portico'},
  ];
}

export const PCW_SHELL_ROUTE: Routes = [
  // Temporary back-office landing: its own page, outside the main layout.
  // {
  //   path:'backoffice',
  //   loadComponent:()=>import('./modules/backoffice/backoffice.component').then(module=>module.BackofficeComponent),
  //   canActivate:[AfterLoginGuard,backofficeGuard],
  //   title:'Back office · Portico'
  // },
  {path:'',component:MainLayoutComponent,canActivate:[AfterLoginGuard,operationsGuard],canActivateChild:[AfterLoginGuard],children:children()},
];

